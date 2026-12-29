import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser, Public } from '../auth/decorators.js';
import type { AuthUser } from '../auth/decorators.js';
import { DeviceKeyGuard } from './device-key.guard.js';
import { HistoryQuery, IngestDto } from './telemetry.dto.js';
import { TelemetryService } from './telemetry.service.js';

@ApiTags('telemetry')
@Controller()
export class TelemetryController {
  constructor(private readonly telemetry: TelemetryService) {}

  @Public() @UseGuards(DeviceKeyGuard) @HttpCode(200) @Post('telemetry')
  @ApiHeader({ name: 'x-api-key', required: true })
  @ApiOperation({ summary: 'Ingest up to 100 sensor readings' })
  ingest(@Body() dto: IngestDto) {
    return this.telemetry.ingest(dto.readings);
  }

  @Get('devices/:id/readings') @ApiBearerAuth()
  @ApiOperation({ summary: 'Reading history of one sensor' })
  history(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Query() q: HistoryQuery) {
    return this.telemetry.history(user, id, q.from, q.to, q.page, q.limit);
  }
}
