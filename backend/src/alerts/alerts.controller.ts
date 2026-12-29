import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser, Roles } from '../auth/decorators.js';
import type { AuthUser } from '../auth/decorators.js';
import { AlertsService } from './alerts.service.js';
import { AssignDto, CreateRuleDto, IncidentQuery, UpdateRuleDto } from './dto.js';

@ApiTags('rules and incidents') @ApiBearerAuth()
@Controller()
export class AlertsController {
  constructor(private readonly alerts: AlertsService) {}

  @Get('rules') @ApiOperation({ summary: 'List detection rules' })
  rules(@CurrentUser() user: AuthUser) {
    return this.alerts.rules(user);
  }

  @Post('rules') @Roles('PLATFORM_ADMIN', 'FARM_MANAGER') @ApiOperation({ summary: 'Create a detection rule' })
  createRule(@CurrentUser() user: AuthUser, @Body() dto: CreateRuleDto) {
    return this.alerts.createRule(user, dto);
  }

  @Patch('rules/:id') @Roles('PLATFORM_ADMIN', 'FARM_MANAGER') @ApiOperation({ summary: 'Configure or disable a rule' })
  updateRule(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateRuleDto) {
    return this.alerts.updateRule(user, id, dto);
  }

  @Get('incidents') @ApiOperation({ summary: 'List incidents' })
  incidents(@CurrentUser() user: AuthUser, @Query() q: IncidentQuery) {
    return this.alerts.incidents(user, q);
  }

  @Get('incidents/assignees') @ApiOperation({ summary: 'Users who can be assigned' })
  assignees(@CurrentUser() user: AuthUser) {
    return this.alerts.assignees(user);
  }

  @Get('incidents/:id') @ApiOperation({ summary: 'Incident with its history' })
  incident(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.alerts.incident(user, id);
  }

  @Post('incidents/:id/acknowledge') @HttpCode(200) @ApiOperation({ summary: 'Acknowledge an open incident' })
  acknowledge(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.alerts.transition(user, id, 'ACKNOWLEDGED');
  }

  @Post('incidents/:id/assign') @HttpCode(200) @Roles('PLATFORM_ADMIN', 'FARM_MANAGER') @ApiOperation({ summary: 'Assign an incident' })
  assign(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: AssignDto) {
    return this.alerts.assign(user, id, dto.assigneeId);
  }

  @Post('incidents/:id/resolve') @HttpCode(200) @ApiOperation({ summary: 'Resolve an incident' })
  resolve(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.alerts.transition(user, id, 'RESOLVED');
  }

  @Get('recommendations') @ApiOperation({ summary: 'Latest explainable irrigation recommendations' })
  recommendations(@CurrentUser() user: AuthUser) {
    return this.alerts.recommendations(user);
  }
}
