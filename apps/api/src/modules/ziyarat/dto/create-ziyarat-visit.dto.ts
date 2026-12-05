import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, Matches, MaxLength } from 'class-validator';

export class CreateZiyaratVisitDto {
  @ApiProperty({ example: 'ziyarat-raudat-tahera' })
  @IsString()
  siteId!: string;

  @ApiProperty({ example: 'raudat-tahera-mumbai' })
  @IsString()
  siteSlug!: string;

  @ApiProperty({ example: '2026-12-06' })
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  visitedIsoDate!: string;

  @ApiPropertyOptional({ example: 'Blessed Maghrib Namaaz and Ziyarat with family.' })
  @IsOptional()
  @IsString()
  @MaxLength(800)
  notes?: string;

  @ApiPropertyOptional({ example: 'With Family' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  accompaniedBy?: string;
}
