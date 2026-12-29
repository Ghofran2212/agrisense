import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayMaxSize, ArrayNotEmpty, IsArray, IsISO8601, IsInt, IsOptional, Max, Min } from 'class-validator';

export class IngestDto {
  @ApiProperty({ example: [{ serial: 'SIM-green-01', value: 41.5, recordedAt: '2026-12-29T12:00:00.000Z' }] })
  @IsArray() @ArrayNotEmpty() @ArrayMaxSize(100)
  readings: object[];
}

export class HistoryQuery {
  @ApiPropertyOptional() @IsOptional() @IsISO8601()
  from?: string;

  @ApiPropertyOptional() @IsOptional() @IsISO8601()
  to?: string;

  @ApiPropertyOptional({ default: 1 }) @IsOptional() @Type(() => Number) @IsInt() @Min(1)
  page: number = 1;

  @ApiPropertyOptional({ default: 100 }) @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(500)
  limit: number = 100;
}
