import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import type { AuthUser } from '../auth/decorators.js';
import { tenantWhere } from '../auth/tenant.js';
import { PrismaService } from '../prisma.service.js';
import type { CreateCropDto, CreateDeviceDto, CreateFarmDto, CreateZoneDto, PageQuery, UpdateDeviceDto } from './dto.js';

const paging = (q: PageQuery) => ({ skip: (q.page - 1) * q.limit, take: q.limit });

/**
 * Every read and write is scoped to the caller's organization.
 * A resource of another organization answers 404, so its existence is not revealed.
 */
@Injectable()
export class CatalogService {
  constructor(private readonly db: PrismaService) {}

  // Organizations
  organizations(user: AuthUser, q: PageQuery) {
    const { organizationId } = tenantWhere(user);
    return this.db.organization.findMany({ where: { id: organizationId, archived: false }, orderBy: { name: 'asc' }, ...paging(q) });
  }
  createOrganization(user: AuthUser, name: string) {
    return this.write(user, 'CREATE', 'organization', (tx) => tx.organization.create({ data: { name } }), (o) => o.id);
  }
  async updateOrganization(user: AuthUser, id: string, data: { name?: string; archived?: boolean }) {
    if (!(await this.db.organization.findUnique({ where: { id } }))) throw new NotFoundException();
    return this.write(user, data.archived ? 'ARCHIVE' : 'UPDATE', 'organization', (tx) => tx.organization.update({ where: { id }, data }), () => id);
  }

  // Farms
  farms(user: AuthUser, q: PageQuery) {
    return this.db.farm.findMany({ where: { ...tenantWhere(user), archived: false }, orderBy: { name: 'asc' }, ...paging(q) });
  }
  async createFarm(user: AuthUser, dto: CreateFarmDto) {
    const organizationId = tenantWhere(user).organizationId ?? dto.organizationId;
    if (!organizationId) throw new BadRequestException('organizationId is required');
    if (!(await this.db.organization.findFirst({ where: { id: organizationId, archived: false } }))) throw new NotFoundException();
    return this.write(user, 'CREATE', 'farm', (tx) => tx.farm.create({ data: { name: dto.name, organizationId } }), (f) => f.id, organizationId);
  }
  async updateFarm(user: AuthUser, id: string, data: { name?: string; archived?: boolean }) {
    const farm = await this.farmOf(user, id);
    return this.write(user, data.archived ? 'ARCHIVE' : 'UPDATE', 'farm', (tx) => tx.farm.update({ where: { id }, data }), () => id, farm.organizationId);
  }

  // Zones
  zones(user: AuthUser, q: PageQuery) {
    return this.db.zone.findMany({ where: { farm: tenantWhere(user), archived: false }, orderBy: { name: 'asc' }, ...paging(q) });
  }
  async createZone(user: AuthUser, dto: CreateZoneDto) {
    const farm = await this.farmOf(user, dto.farmId);
    return this.write(user, 'CREATE', 'zone', (tx) => tx.zone.create({ data: { name: dto.name, farmId: farm.id } }), (z) => z.id, farm.organizationId);
  }
  async updateZone(user: AuthUser, id: string, data: { name?: string; archived?: boolean }) {
    const zone = await this.zoneOf(user, id);
    return this.write(user, data.archived ? 'ARCHIVE' : 'UPDATE', 'zone', (tx) => tx.zone.update({ where: { id }, data }), () => id, zone.farm.organizationId);
  }

  // Crops
  crops(user: AuthUser, q: PageQuery) {
    return this.db.crop.findMany({ where: { zone: { farm: tenantWhere(user) }, archived: false }, orderBy: { name: 'asc' }, ...paging(q) });
  }
  async createCrop(user: AuthUser, dto: CreateCropDto) {
    const zone = await this.zoneOf(user, dto.zoneId);
    return this.write(user, 'CREATE', 'crop', (tx) => tx.crop.create({ data: { name: dto.name, zoneId: zone.id } }), (c) => c.id, zone.farm.organizationId);
  }
  async updateCrop(user: AuthUser, id: string, data: { name?: string; archived?: boolean }) {
    const crop = await this.db.crop.findFirst({ where: { id, zone: { farm: tenantWhere(user) } }, include: { zone: { include: { farm: true } } } });
    if (!crop) throw new NotFoundException();
    return this.write(user, data.archived ? 'ARCHIVE' : 'UPDATE', 'crop', (tx) => tx.crop.update({ where: { id }, data }), () => id, crop.zone.farm.organizationId);
  }

  // Devices, with their latest reading
  devices(user: AuthUser, q: PageQuery) {
    return this.db.device.findMany({
      where: { zone: { farm: tenantWhere(user) } },
      include: { readings: { orderBy: { recordedAt: 'desc' }, take: 1, select: { value: true, recordedAt: true } } },
      orderBy: { serial: 'asc' },
      ...paging(q),
    });
  }
  async createDevice(user: AuthUser, dto: CreateDeviceDto) {
    const zone = await this.zoneOf(user, dto.zoneId);
    return this.write(user, 'CREATE', 'device', (tx) => tx.device.create({ data: { serial: dto.serial, metric: dto.metric, zoneId: zone.id } }), (d) => d.id, zone.farm.organizationId);
  }
  async updateDevice(user: AuthUser, id: string, dto: UpdateDeviceDto) {
    const device = await this.db.device.findFirst({ where: { id, zone: { farm: tenantWhere(user) } }, include: { zone: { include: { farm: true } } } });
    if (!device) throw new NotFoundException();
    const organizationId = device.zone.farm.organizationId;
    if (dto.zoneId) {
      const target = await this.zoneOf(user, dto.zoneId);
      if (target.farm.organizationId !== organizationId) throw new BadRequestException('A device cannot change organization');
    }
    return this.write(user, 'UPDATE', 'device', (tx) => tx.device.update({ where: { id }, data: { metric: dto.metric, zoneId: dto.zoneId } }), () => id, organizationId);
  }

  // Audit trail
  auditLogs(user: AuthUser, q: PageQuery) {
    return this.db.auditLog.findMany({ where: tenantWhere(user), orderBy: { createdAt: 'desc' }, ...paging(q) });
  }

  private async farmOf(user: AuthUser, id: string) {
    const farm = await this.db.farm.findFirst({ where: { id, ...tenantWhere(user) } });
    if (!farm) throw new NotFoundException();
    return farm;
  }
  private async zoneOf(user: AuthUser, id: string) {
    const zone = await this.db.zone.findFirst({ where: { id, farm: tenantWhere(user) }, include: { farm: true } });
    if (!zone) throw new NotFoundException();
    return zone;
  }

  /** The change and its audit record are committed together, or not at all. */
  private async write<T>(
    user: AuthUser, action: string, resource: string,
    run: (tx: Prisma.TransactionClient) => Promise<T>,
    idOf: (result: T) => string, organizationId?: string,
  ): Promise<T> {
    try {
      return await this.db.$transaction(async (tx) => {
        const result = await run(tx);
        const resourceId = idOf(result);
        await tx.auditLog.create({
          data: { userId: user.sub, action, resource, resourceId, organizationId: organizationId ?? (resource === 'organization' ? resourceId : null) },
        });
        return result;
      });
    } catch (error) {
      if ((error as { code?: string }).code === 'P2002') throw new ConflictException('Already exists');
      throw error;
    }
  }
}
