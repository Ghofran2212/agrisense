import { ApiProperty, ApiPropertyOptional, OmitType, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsBoolean, IsIn, IsInt, IsNumber, IsOptional, IsUUID, Max, Min } from 'class-validator';

const METRICS = ['SOIL_MOISTURE', 'AIR_TEMPERATURE', 'AIR_HUMIDITY', 'WATER_FLOW', 'RESERVOIR_LEVEL'] as const;
const TYPES = ['BELOW', 'ABOVE', 'MISSING'] as const;
const SEVERITIES = ['INFO', 'WARNING', 'CRITICAL'] as const;
const STATUSES = ['OPEN', 'ACKNOWLEDGED', 'RESOLVED'] as const;

export class CreateRuleDto {
  @ApiProperty({ enum: METRICS }) @IsIn(METRICS) metric: (typeof METRICS)[number];
  @ApiProperty({ enum: TYPES }) @IsIn(TYPES) type: (typeof TYPES)[number];
  @ApiPropertyOptional({ description: 'Value limit, or seconds of silence for MISSING' }) @IsOptional() @IsNumber() threshold?: number;
  @ApiProperty({ enum: SEVERITIES }) @IsIn(SEVERITIES) severity: (typeof SEVERITIES)[number];
  @ApiPropertyOptional({ default: 300 }) @IsOptional() @IsInt() @Min(0) cooldownSeconds?: number;
  @ApiPropertyOptional({ default: 900 }) @IsOptional() @IsInt() @Min(10) escalateSeconds?: number;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() enabled?: boolean;
  @ApiPropertyOptional({ description: 'Platform administrators only' }) @IsOptional() @IsUUID() organizationId?: string;
}
export class UpdateRuleDto extends PartialType(OmitType(CreateRuleDto, ['metric', 'type', 'organizationId'] as const)) {}

export class IncidentQuery {
  @ApiPropertyOptional({ enum: STATUSES }) @IsOptional() @IsIn(STATUSES) status?: (typeof STATUSES)[number];
  @ApiPropertyOptional({ default: 1 }) @IsOptional() @Type(() => Number) @IsInt() @Min(1) page: number = 1;
  @ApiPropertyOptional({ default: 20 }) @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) limit: number = 20;
}
export class AssignDto {
  @ApiProperty() @IsUUID() assigneeId: string;
}
