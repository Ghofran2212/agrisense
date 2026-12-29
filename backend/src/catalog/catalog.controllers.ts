import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser, Roles } from '../auth/decorators.js';
import type { AuthUser } from '../auth/decorators.js';
import { CatalogService } from './catalog.service.js';
import { CreateCropDto, CreateDeviceDto, CreateFarmDto, CreateZoneDto, NameDto, PageQuery, UpdateDeviceDto } from './dto.js';

@ApiTags('organizations') @ApiBearerAuth()
@Controller('organizations')
export class OrganizationController {
  constructor(private readonly catalog: CatalogService) {}

  @Get() @ApiOperation({ summary: 'List organizations of the caller organization (paginated)' })
  list(@CurrentUser() user: AuthUser, @Query() query: PageQuery) {
    return this.catalog.organizations(user, query);
  }

  @Post() @Roles('PLATFORM_ADMIN') @ApiOperation({ summary: 'Create a organization' })
  create(@CurrentUser() user: AuthUser, @Body() dto: NameDto) {
    return this.catalog.createOrganization(user, dto.name);
  }

  @Patch(':id') @Roles('PLATFORM_ADMIN') @ApiOperation({ summary: 'Rename a organization' })
  update(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: NameDto) {
    return this.catalog.updateOrganization(user, id, { name: dto.name });
  }

  @Post(':id/archive') @Roles('PLATFORM_ADMIN') @ApiOperation({ summary: 'Archive a organization' })
  archive(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.catalog.updateOrganization(user, id, { archived: true });
  }
}

@ApiTags('farms') @ApiBearerAuth()
@Controller('farms')
export class FarmController {
  constructor(private readonly catalog: CatalogService) {}

  @Get() @ApiOperation({ summary: 'List farms of the caller organization (paginated)' })
  list(@CurrentUser() user: AuthUser, @Query() query: PageQuery) {
    return this.catalog.farms(user, query);
  }

  @Post() @Roles('PLATFORM_ADMIN', 'FARM_MANAGER') @ApiOperation({ summary: 'Create a farm' })
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateFarmDto) {
    return this.catalog.createFarm(user, dto);
  }

  @Patch(':id') @Roles('PLATFORM_ADMIN', 'FARM_MANAGER') @ApiOperation({ summary: 'Rename a farm' })
  update(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: NameDto) {
    return this.catalog.updateFarm(user, id, { name: dto.name });
  }

  @Post(':id/archive') @Roles('PLATFORM_ADMIN', 'FARM_MANAGER') @ApiOperation({ summary: 'Archive a farm' })
  archive(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.catalog.updateFarm(user, id, { archived: true });
  }
}

@ApiTags('zones') @ApiBearerAuth()
@Controller('zones')
export class ZoneController {
  constructor(private readonly catalog: CatalogService) {}

  @Get() @ApiOperation({ summary: 'List zones of the caller organization (paginated)' })
  list(@CurrentUser() user: AuthUser, @Query() query: PageQuery) {
    return this.catalog.zones(user, query);
  }

  @Post() @Roles('PLATFORM_ADMIN', 'FARM_MANAGER') @ApiOperation({ summary: 'Create a zone' })
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateZoneDto) {
    return this.catalog.createZone(user, dto);
  }

  @Patch(':id') @Roles('PLATFORM_ADMIN', 'FARM_MANAGER') @ApiOperation({ summary: 'Rename a zone' })
  update(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: NameDto) {
    return this.catalog.updateZone(user, id, { name: dto.name });
  }

  @Post(':id/archive') @Roles('PLATFORM_ADMIN', 'FARM_MANAGER') @ApiOperation({ summary: 'Archive a zone' })
  archive(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.catalog.updateZone(user, id, { archived: true });
  }
}

@ApiTags('crops') @ApiBearerAuth()
@Controller('crops')
export class CropController {
  constructor(private readonly catalog: CatalogService) {}

  @Get() @ApiOperation({ summary: 'List crops of the caller organization (paginated)' })
  list(@CurrentUser() user: AuthUser, @Query() query: PageQuery) {
    return this.catalog.crops(user, query);
  }

  @Post() @Roles('PLATFORM_ADMIN', 'FARM_MANAGER') @ApiOperation({ summary: 'Create a crop' })
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateCropDto) {
    return this.catalog.createCrop(user, dto);
  }

  @Patch(':id') @Roles('PLATFORM_ADMIN', 'FARM_MANAGER') @ApiOperation({ summary: 'Rename a crop' })
  update(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: NameDto) {
    return this.catalog.updateCrop(user, id, { name: dto.name });
  }

  @Post(':id/archive') @Roles('PLATFORM_ADMIN', 'FARM_MANAGER') @ApiOperation({ summary: 'Archive a crop' })
  archive(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.catalog.updateCrop(user, id, { archived: true });
  }
}

@ApiTags('devices') @ApiBearerAuth()
@Controller('devices')
export class DeviceController {
  constructor(private readonly catalog: CatalogService) {}

  @Get() @ApiOperation({ summary: 'List devices of the caller organization (paginated)' })
  list(@CurrentUser() user: AuthUser, @Query() query: PageQuery) {
    return this.catalog.devices(user, query);
  }

  @Post() @Roles('PLATFORM_ADMIN', 'FARM_MANAGER') @ApiOperation({ summary: 'Create a device' })
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateDeviceDto) {
    return this.catalog.createDevice(user, dto);
  }

  @Patch(':id') @Roles('PLATFORM_ADMIN', 'FARM_MANAGER') @ApiOperation({ summary: 'Configure a sensor' })
  update(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateDeviceDto) {
    return this.catalog.updateDevice(user, id, dto);
  }
}

@ApiTags('audit') @ApiBearerAuth()
@Controller('audit-logs')
export class AuditController {
  constructor(private readonly catalog: CatalogService) {}

  @Get() @Roles('PLATFORM_ADMIN', 'FARM_MANAGER') @ApiOperation({ summary: 'Read the audit trail' })
  list(@CurrentUser() user: AuthUser, @Query() query: PageQuery) {
    return this.catalog.auditLogs(user, query);
  }
}
