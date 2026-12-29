import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import type { Device, Farm, Rule, Zone } from '@prisma/client';
import type { AuthUser } from '../auth/decorators.js';
import { tenantWhere } from '../auth/tenant.js';
import { PrismaService } from '../prisma.service.js';
import { RealtimeGateway } from '../telemetry/realtime.gateway.js';
import type { CreateRuleDto, IncidentQuery, UpdateRuleDto } from './dto.js';
import { ALLOWED_FROM, adviceFor, inCooldown, isBreach, shouldEscalate } from './rules.js';

export type LocatedDevice = Device & { zone: Zone & { farm: Farm } };

@Injectable()
export class AlertsService {
  constructor(private readonly db: PrismaService, private readonly realtime: RealtimeGateway) {}

  /** Called only for fresh readings newer than the last one: late data never raises an alert. */
  async onReading(device: LocatedDevice, value: number, recordedAt: Date) {
    const rules = await this.db.rule.findMany({
      where: { organizationId: device.zone.farm.organizationId, metric: device.metric, enabled: true, type: { not: 'MISSING' } },
    });
    for (const rule of rules) {
      if (!isBreach(rule.type, rule.threshold, value)) continue;
      await this.raise(rule, device, { value, recordedAt: recordedAt.toISOString(), threshold: rule.threshold });
    }
  }

  async checkMissing() {
    const rules = await this.db.rule.findMany({ where: { type: 'MISSING', enabled: true } });
    for (const rule of rules) {
      const seconds = rule.threshold ?? 30;
      const silent = await this.db.device.findMany({
        where: { metric: rule.metric, lastSeenAt: { lt: new Date(Date.now() - seconds * 1000) }, zone: { farm: { organizationId: rule.organizationId } } },
        include: { zone: { include: { farm: true } } },
      });
      for (const device of silent) {
        await this.raise(rule, device, { lastSeenAt: device.lastSeenAt?.toISOString() ?? null, silentSeconds: seconds });
      }
    }
  }

  /** One active incident per rule and sensor, guaranteed by the unique activeKey column. */
  private async raise(rule: Rule, device: LocatedDevice, evidence: Record<string, string | number | null>) {
    const organizationId = device.zone.farm.organizationId;
    const activeKey = rule.id + ':' + device.id;

    const active = await this.db.incident.findUnique({ where: { activeKey } });
    if (active) {
      if (!shouldEscalate(active.severity, active.openedAt, rule.escalateSeconds)) return;
      const { count } = await this.db.incident.updateMany({ where: { id: active.id, severity: { not: 'CRITICAL' } }, data: { severity: 'CRITICAL' } });
      if (count === 1) {
        await this.db.incidentEvent.create({ data: { incidentId: active.id, action: 'ESCALATED' } });
        this.realtime.publish(organizationId, 'incident', { id: active.id, severity: 'CRITICAL' });
      }
      return;
    }

    const last = await this.db.incident.findFirst({ where: { ruleId: rule.id, deviceId: device.id, status: 'RESOLVED' }, orderBy: { resolvedAt: 'desc' } });
    if (inCooldown(last?.resolvedAt ?? null, rule.cooldownSeconds)) return;

    try {
      const incident = await this.db.$transaction(async (tx) => {
        const created = await tx.incident.create({
          data: { organizationId, deviceId: device.id, ruleId: rule.id, severity: rule.severity, activeKey, events: { create: { action: 'OPENED' } } },
        });
        await tx.recommendation.create({
          data: {
            zoneId: device.zoneId,
            priority: rule.severity,
            reason: rule.type === 'MISSING' ? device.serial + ' stopped sending readings' : device.serial + ': ' + rule.metric + ' is ' + rule.type.toLowerCase() + ' the configured threshold',
            action: adviceFor(rule.metric, rule.type),
            evidence: { serial: device.serial, zone: device.zone.name, ...evidence },
          },
        });
        return created;
      });
      this.realtime.publish(organizationId, 'incident', incident);
    } catch (error) {
      // Another reading opened the same incident at the same moment.
      if ((error as { code?: string }).code !== 'P2002') throw error;
    }
  }

  // Rules
  rules(user: AuthUser) {
    return this.db.rule.findMany({ where: tenantWhere(user), orderBy: { metric: 'asc' } });
  }

  async createRule(user: AuthUser, dto: CreateRuleDto) {
    const organizationId = tenantWhere(user).organizationId ?? dto.organizationId;
    if (!organizationId) throw new BadRequestException('organizationId is required');
    if (dto.type !== 'MISSING' && dto.threshold === undefined) throw new BadRequestException('threshold is required');
    return this.db.$transaction(async (tx) => {
      const rule = await tx.rule.create({ data: { ...dto, organizationId } });
      await tx.auditLog.create({ data: { userId: user.sub, organizationId, action: 'CREATE', resource: 'rule', resourceId: rule.id } });
      return rule;
    });
  }

  async updateRule(user: AuthUser, id: string, dto: UpdateRuleDto) {
    const rule = await this.db.rule.findFirst({ where: { id, ...tenantWhere(user) } });
    if (!rule) throw new NotFoundException();
    return this.db.$transaction(async (tx) => {
      const updated = await tx.rule.update({ where: { id }, data: dto });
      await tx.auditLog.create({ data: { userId: user.sub, organizationId: rule.organizationId, action: 'UPDATE', resource: 'rule', resourceId: id } });
      return updated;
    });
  }

  // Incidents
  incidents(user: AuthUser, q: IncidentQuery) {
    return this.db.incident.findMany({
      where: { ...tenantWhere(user), status: q.status },
      include: { device: { select: { serial: true, metric: true } } },
      orderBy: { openedAt: 'desc' },
      skip: (q.page - 1) * q.limit,
      take: q.limit,
    });
  }

  async incident(user: AuthUser, id: string) {
    const found = await this.db.incident.findFirst({
      where: { id, ...tenantWhere(user) },
      include: { events: { orderBy: { createdAt: 'asc' } }, device: { select: { serial: true, metric: true } } },
    });
    if (!found) throw new NotFoundException();
    return found;
  }

  async transition(user: AuthUser, id: string, to: 'ACKNOWLEDGED' | 'RESOLVED') {
    const current = await this.incident(user, id);
    const data = to === 'RESOLVED' ? { status: to, resolvedAt: new Date(), activeKey: null } : { status: to };
    return this.change(user, current.organizationId, id, to, { status: { in: ALLOWED_FROM[to] } }, data);
  }

  async assign(user: AuthUser, id: string, assigneeId: string) {
    const current = await this.incident(user, id);
    const assignee = await this.db.user.findFirst({ where: { id: assigneeId, organizationId: current.organizationId } });
    if (!assignee) throw new BadRequestException('Assignee must belong to the same organization');
    return this.change(user, current.organizationId, id, 'ASSIGNED', { status: { not: 'RESOLVED' } }, { assigneeId });
  }

  assignees(user: AuthUser) {
    return this.db.user.findMany({ where: tenantWhere(user), select: { id: true, email: true, role: true } });
  }

  recommendations(user: AuthUser) {
    return this.db.recommendation.findMany({
      where: { zone: { farm: tenantWhere(user) } },
      include: { zone: { select: { name: true } } },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  }

  /** Conditional update, history and audit in one transaction. */
  private async change(
    user: AuthUser, organizationId: string, id: string, action: string,
    condition: { status: { in: ('OPEN' | 'ACKNOWLEDGED' | 'RESOLVED')[] } | { not: 'RESOLVED' } },
    data: { status?: 'ACKNOWLEDGED' | 'RESOLVED'; resolvedAt?: Date; activeKey?: null; assigneeId?: string },
  ) {
    await this.db.$transaction(async (tx) => {
      const { count } = await tx.incident.updateMany({ where: { id, ...condition }, data });
      if (count !== 1) throw new ConflictException('Transition not allowed from the current status');
      await tx.incidentEvent.create({ data: { incidentId: id, action, userId: user.sub } });
      await tx.auditLog.create({ data: { userId: user.sub, organizationId, action, resource: 'incident', resourceId: id } });
    });
    this.realtime.publish(organizationId, 'incident', { id, action });
    return this.incident(user, id);
  }
}
