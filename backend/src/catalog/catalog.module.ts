import { Module } from '@nestjs/common';
import { AuditController, CropController, DeviceController, FarmController, OrganizationController, ZoneController } from './catalog.controllers.js';
import { CatalogService } from './catalog.service.js';

@Module({
  controllers: [OrganizationController, FarmController, ZoneController, CropController, DeviceController, AuditController],
  providers: [CatalogService],
})
export class CatalogModule {}
