import { ApiProperty, ApiPropertyOptional, OmitType, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsNotEmpty, IsOptional, IsString, IsUUID, Max, MaxLength, Min } from 'class-validator';

export const METRICS = ['SOIL_MOISTURE', 'AIR_TEMPERATURE', 'AIR_HUMIDITY', 'WATER_FLOW', 'RESERVOIR_LEVEL'] as const;

export class PageQuery {
  @ApiPropertyOptional({ default: 1 }) @IsOptional() @Type(() => Number) @IsInt() @Min(1)
  page: number = 1;

  @ApiPropertyOptional({ default: 20, maximum: 100 }) @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100)
  limit: number = 20;
}

export class NameDto {
  @ApiProperty({ example: 'North field' }) @IsString() @IsNotEmpty() @MaxLength(100)
  name: string;
}
export class CreateFarmDto extends NameDto {
  @ApiPropertyOptional({ description: 'Required for platform administrators only' }) @IsOptional() @IsUUID()
  organizationId?: string;
}
export class CreateZoneDto extends NameDto {
  @ApiProperty() @IsUUID()
  farmId: string;
}
export class CreateCropDto extends NameDto {
  @ApiProperty() @IsUUID()
  zoneId: string;
}
export class CreateDeviceDto {
  @ApiProperty({ example: 'SM-001' }) @IsString() @IsNotEmpty() @MaxLength(50)
  serial: string;

  @ApiProperty({ enum: METRICS }) @IsIn(METRICS)
  metric: (typeof METRICS)[number];

  @ApiProperty() @IsUUID()
  zoneId: string;
}
export class UpdateDeviceDto extends PartialType(OmitType(CreateDeviceDto, ['serial'] as const)) {}
