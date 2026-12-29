import { BadRequestException, Controller, Get, Header, Module, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiPropertyOptional, ApiTags } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsISO8601, IsNumber, IsOptional, IsUUID, Max, Min } from 'class-validator';
import { CurrentUser } from '../auth/decorators.js';
import type { AuthUser } from '../auth/decorators.js';
import { tenantWhere } from '../auth/tenant.js';
import { PrismaService } from '../prisma.service.js';
import { bucketSeconds, csvCell, waterIndicators } from './calc.js';

export class AnalyticsQuery {
  @ApiPropertyOptional({ description: 'Default: one hour ago' }) @IsOptional() @IsISO8601() from?: string;
  @ApiPropertyOptional({ description: 'Default: now' }) @IsOptional() @IsISO8601() to?: string;
  @ApiPropertyOptional() @IsOptional() @IsUUID() zoneId?: string;
  @ApiPropertyOptional({ default: 15 }) @IsOptional() @Type(() => Number) @IsNumber() @Min(0) @Max(1000) baselineLpm: number = 15;
}

function period(q: AnalyticsQuery) {
  const to = q.to ? new Date(q.to) : new Date();
  const from = q.from ? new Date(q.from) : new Date(to.getTime() - 3_600_000);
  if (from >= to) throw new BadRequestException('from must be before to');
  if (to.getTime() - from.getTime() > 31 * 86_400_000) throw new BadRequestException('Period is limited to 31 days');
  return { from, to };
}

@ApiTags('analytics') @ApiBearerAuth()
@Controller('analytics')
export class AnalyticsController {
  constructor(private readonly db: PrismaService) {}

  @Get() @ApiOperation({ summary: 'Trends and water indicators over a period' })
  async summary(@CurrentUser() user: AuthUser, @Query() q: AnalyticsQuery) {
    const { from, to } = period(q);
    const org = tenantWhere(user).organizationId ?? null;
    const zone = q.zoneId ?? null;
    const step = bucketSeconds(from, to);

    const trends = await this.db.$queryRaw<{ bucket: unknown; metric: string; average: unknown }[]>`
      SELECT FLOOR(UNIX_TIMESTAMP(r.recordedAt) / ${step}) * ${step} AS bucket, d.metric AS metric, AVG(r.value) AS average
      FROM Reading r JOIN Device d ON d.id = r.deviceId JOIN Zone z ON z.id = d.zoneId JOIN Farm f ON f.id = z.farmId
      WHERE r.recordedAt BETWEEN ${from} AND ${to}
        AND (${org} IS NULL OR f.organizationId = ${org}) AND (${zone} IS NULL OR z.id = ${zone})
      GROUP BY bucket, d.metric ORDER BY bucket`;

    // Volume = flow x time since the previous reading of the same sensor, capped at 1 minute so gaps are not invented.
    const [water] = await this.db.$queryRaw<{ liters: unknown; minutes: unknown }[]>`
      SELECT SUM(t.value * t.minutes) AS liters, SUM(t.minutes) AS minutes FROM (
        SELECT r.value, LEAST(TIMESTAMPDIFF(MICROSECOND, LAG(r.recordedAt) OVER (PARTITION BY r.deviceId ORDER BY r.recordedAt), r.recordedAt) / 60000000, 1) AS minutes
        FROM Reading r JOIN Device d ON d.id = r.deviceId JOIN Zone z ON z.id = d.zoneId JOIN Farm f ON f.id = z.farmId
        WHERE d.metric = 'WATER_FLOW' AND r.recordedAt BETWEEN ${from} AND ${to}
          AND (${org} IS NULL OR f.organizationId = ${org}) AND (${zone} IS NULL OR z.id = ${zone})
      ) t`;

    return {
      from, to,
      trends: trends.map((row) => ({ at: new Date(Number(row.bucket) * 1000), metric: row.metric, average: Number(row.average) })),
      water: waterIndicators(Number(water?.liters ?? 0), Number(water?.minutes ?? 0), q.baselineLpm),
    };
  }

  @Get('export') @ApiOperation({ summary: 'Export readings as CSV (10 000 most recent rows)' })
  @Header('Content-Type', 'text/csv; charset=utf-8') @Header('Content-Disposition', 'attachment; filename="readings.csv"')
  async export(@CurrentUser() user: AuthUser, @Query() q: AnalyticsQuery) {
    const { from, to } = period(q);
    const rows = await this.db.reading.findMany({
      where: { recordedAt: { gte: from, lte: to }, device: { zoneId: q.zoneId, zone: { farm: tenantWhere(user) } } },
      include: { device: { include: { zone: { include: { farm: true } } } } },
      orderBy: { recordedAt: 'desc' },
      take: 10_000,
    });
    const lines = rows.map((r) =>
      [r.recordedAt.toISOString(), r.device.zone.farm.name, r.device.zone.name, r.device.serial, r.device.metric, r.value].map(csvCell).join(','));
    return ['recordedAt,farm,zone,serial,metric,value', ...lines].join('\r\n');
  }
}

@Module({ controllers: [AnalyticsController] })
export class AnalyticsModule {}
