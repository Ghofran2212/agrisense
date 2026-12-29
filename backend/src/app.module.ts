import { TelemetryModule } from './telemetry/telemetry.module.js';
import { CatalogModule } from './catalog/catalog.module.js';
import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module.js';
import { HealthController } from './health.controller.js';
import { PrismaModule } from './prisma.service.js';

import { AnalyticsModule } from './analytics/analytics.module.js';

@Module({
  imports: [PrismaModule, AuthModule, CatalogModule, TelemetryModule, AnalyticsModule],
  controllers: [HealthController],
})
export class AppModule {}
