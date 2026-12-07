import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

export class CreateQaiyaamUpdateDto {
  @ApiProperty({ example: 'Mumbai' })
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  currentCity!: string;

  @ApiProperty({ example: 'India' })
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  country!: string;

  @ApiProperty({ example: '2026-11-28' })
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'arrivedIsoDate must be YYYY-MM-DD' })
  arrivedIsoDate!: string;

  @ApiPropertyOptional({ example: 'Saifee Masjid Waaz Mubarak programme' })
  @IsOptional()
  @IsString()
  @MaxLength(240)
  programSubtitle?: string;

  @ApiPropertyOptional({ example: 'Next: Waaz Mubarak · Saifee Masjid, 6:00 PM' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  upcomingSchedule?: string;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  makeCurrent?: boolean;
}

export class UpdateQaiyaamRecordDto {
  @ApiPropertyOptional({ example: 'Mumbai' })
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  currentCity?: string;

  @ApiPropertyOptional({ example: 'India' })
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  country?: string;

  @ApiPropertyOptional({ example: '2026-11-28' })
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'arrivedIsoDate must be YYYY-MM-DD' })
  arrivedIsoDate?: string;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(240)
  programSubtitle?: string | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  upcomingSchedule?: string | null;
}
