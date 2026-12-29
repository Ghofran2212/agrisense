import { Injectable, Logger, NotFoundException, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import type { AuthUser } from '../auth/decorators.js';
import { tenantWhere } from '../auth/tenant.js';
import { PrismaService } from '../prisma.service.js';
import { AlertsService } from '../alerts/alerts.service.js';
import { invalidReason } from './readings.js';
import { RealtimeGateway } from './realtime.gateway.js';

const offlineAfterMs = () => Number(process.env.OFFLINE_AFTER_SECONDS ?? 30) * 1000;

@Injectable()
export class TelemetryService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(TelemetryService.name);
  private timer?: NodeJS.Timeout;

  constructor(private readonly db: PrismaService, private readonly realtime: RealtimeGateway, private readonly alerts: AlertsService) {}

  onModuleInit() {
    this.timer = setInterval(() => {
      this.markOffline().then(() => this.alerts.checkMissing()).catch((error) => this.logger.error('Offline check failed', error.stack));
    }, 10_000);
  }
  onModuleDestroy() {
    clearInterval(this.timer);
  }

  /** Each item is handled on its own: one bad reading does not reject the batch. */
  async ingest(items: unknown[]) {
    const result = { accepted: 0, duplicates: 0, rejected: [] as { index: number; reason: string }[] };
    for (const [index, item] of items.entries()) {
      const { serial, value, recordedAt } = (item ?? {}) as Record<string, unknown>;
      const device = typeof serial === 'string'
        ? await this.db.device.findUnique({ where: { serial }, include: { zone: { include: { farm: true } } } })
        : null;
      const reason = device ? invalidReason(device.metric, value, recordedAt) : 'unknown device';
      if (!device || reason) {
        result.rejected.push({ index, reason: reason ?? 'unknown device' });
        continue;
      }

      const at = new Date(recordedAt as string);
      try {
        await this.db.reading.create({ data: { deviceId: device.id, value: value as number, recordedAt: at } });
      } catch (error) {
        if ((error as { code?: string }).code !== 'P2002') throw error;
        result.duplicates++;
        continue;
      }
      result.accepted++;

      // A late reading is stored in history but never replaces a newer device state.
      const fresh = Date.now() - at.getTime() < offlineAfterMs();
      const { count } = await this.db.device.updateMany({
        where: { id: device.id, OR: [{ lastSeenAt: null }, { lastSeenAt: { lt: at } }] },
        data: { lastSeenAt: at, ...(fresh ? { status: 'ONLINE' as const } : {}) },
      });
      if (count === 1) {
        this.realtime.publish(device.zone.farm.organizationId, 'reading', {
          deviceId: device.id, serial, metric: device.metric, value, recordedAt: at, status: fresh ? 'ONLINE' : device.status,
        });
        if (fresh) await this.alerts.onReading(device, value as number, at);
      }
    }
    return result;
  }

  async markOffline() {
    const cutoff = new Date(Date.now() - offlineAfterMs());
    const stale = await this.db.device.findMany({
      where: { status: 'ONLINE', lastSeenAt: { lt: cutoff } },
      include: { zone: { include: { farm: true } } },
    });
    for (const device of stale) {
      const { count } = await this.db.device.updateMany({
        where: { id: device.id, lastSeenAt: { lt: cutoff } },
        data: { status: 'OFFLINE' },
      });
      if (count === 1) {
        this.realtime.publish(device.zone.farm.organizationId, 'device-status', { deviceId: device.id, status: 'OFFLINE' });
      }
    }
  }

  async history(user: AuthUser, deviceId: string, from?: string, to?: string, page = 1, limit = 100) {
    const device = await this.db.device.findFirst({ where: { id: deviceId, zone: { farm: tenantWhere(user) } } });
    if (!device) throw new NotFoundException();
    return this.db.reading.findMany({
      where: { deviceId, recordedAt: { gte: from ? new Date(from) : undefined, lte: to ? new Date(to) : undefined } },
      orderBy: { recordedAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
      select: { value: true, recordedAt: true, receivedAt: true },
    });
  }
}
