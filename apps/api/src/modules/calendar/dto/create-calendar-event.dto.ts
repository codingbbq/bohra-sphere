import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsEnum, IsOptional, IsString, Matches, MaxLength } from 'class-validator';
import {
  CalendarAnchorType,
  CalendarEventTag,
  CalendarRecurrence,
} from '@bohra-sphere/shared-types';

export class CreateCalendarEventDto {
  @ApiPropertyOptional({ example: 'user-uuid' })
  @IsOptional()
  @IsString()
  userId?: string;

  @ApiProperty({ example: 'Bawa Saheb Waras & Fatiha' })
  @IsString()
  @MaxLength(140)
  title!: string;

  @ApiPropertyOptional({ example: 'Saifee Masjid, Mumbai' })
  @IsOptional()
  @IsString()
  @MaxLength(160)
  location?: string;

  @ApiPropertyOptional({ example: 'Surah Yasin recitation before Maghrib' })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string;

  @ApiProperty({ example: '2026-12-05', description: 'Selected date in YYYY-MM-DD' })
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  isoDate!: string;

  @ApiPropertyOptional({ example: '07:00 PM' })
  @IsOptional()
  @IsString()
  startTime?: string;

  @ApiPropertyOptional({ example: '08:30 PM' })
  @IsOptional()
  @IsString()
  endTime?: string;

  @ApiPropertyOptional({ example: false })
  @IsOptional()
  @IsBoolean()
  isAllDay?: boolean;

  @ApiProperty({ enum: CalendarEventTag, example: CalendarEventTag.WARAS })
  @IsEnum(CalendarEventTag)
  tag!: CalendarEventTag;

  @ApiProperty({ enum: CalendarAnchorType, example: CalendarAnchorType.MISRI })
  @IsEnum(CalendarAnchorType)
  anchor!: CalendarAnchorType;

  @ApiProperty({ enum: CalendarRecurrence, example: CalendarRecurrence.YEARLY })
  @IsEnum(CalendarRecurrence)
  recurrence!: CalendarRecurrence;
}
