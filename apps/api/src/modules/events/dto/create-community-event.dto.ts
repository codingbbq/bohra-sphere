import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsEnum,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import { EventOccasionType } from '@bohra-sphere/shared-types';

export class CreateCommunityEventDto {
  @ApiProperty({ example: 'Idrish Bhai' })
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  hostName!: string;

  @ApiProperty({ example: 'Shukrana Darees & Salawaat Jaman' })
  @IsString()
  @MinLength(2)
  @MaxLength(140)
  title!: string;

  @ApiProperty({ enum: EventOccasionType, example: EventOccasionType.DAREES })
  @IsEnum(EventOccasionType)
  occasionType!: EventOccasionType;

  @ApiPropertyOptional({ example: 'Parking available in Basement B1.' })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string;

  @ApiPropertyOptional({
    description: 'Optional customized invitation message template with placeholders',
  })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  customMessage?: string;

  @ApiProperty({ example: '2026-12-12', description: 'Gregorian YYYY-MM-DD date' })
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'isoDate must be in YYYY-MM-DD format' })
  isoDate!: string;

  @ApiProperty({ example: '07:30 PM' })
  @IsString()
  @MinLength(2)
  @MaxLength(30)
  startTime!: string;

  @ApiPropertyOptional({ example: '09:30 PM' })
  @IsOptional()
  @IsString()
  @MaxLength(30)
  endTime?: string;

  @ApiProperty({ example: 'Saifee Masjid Jamaatkhana Hall, Bhendi Bazaar, Mumbai' })
  @IsString()
  @MinLength(3)
  @MaxLength(300)
  venueAddress!: string;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  syncToCalendar?: boolean;
}

export class UpdateCommunityEventDto {
  @ApiPropertyOptional({ example: 'Idrish Bhai' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  hostName?: string;

  @ApiPropertyOptional({ example: 'Shukrana Darees & Jaman' })
  @IsOptional()
  @IsString()
  @MaxLength(140)
  title?: string;

  @ApiPropertyOptional({ enum: EventOccasionType })
  @IsOptional()
  @IsEnum(EventOccasionType)
  occasionType?: EventOccasionType;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  customMessage?: string;

  @ApiPropertyOptional({ example: '2026-12-12' })
  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'isoDate must be in YYYY-MM-DD format' })
  isoDate?: string;

  @ApiPropertyOptional({ example: '07:30 PM' })
  @IsOptional()
  @IsString()
  @MaxLength(30)
  startTime?: string;

  @ApiPropertyOptional({ example: '09:30 PM' })
  @IsOptional()
  @IsString()
  @MaxLength(30)
  endTime?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(300)
  venueAddress?: string;
}
