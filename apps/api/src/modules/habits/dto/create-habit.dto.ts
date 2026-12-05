import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { HabitCategory } from '@bohra-sphere/shared-types';

export class CreateHabitDto {
  @ApiProperty({ example: 'Morning Dua & Surah Yasin' })
  @IsString()
  @MaxLength(120)
  title!: string;

  @ApiPropertyOptional({ example: '15 mins after Fajr' })
  @IsOptional()
  @IsString()
  @MaxLength(160)
  subtitle?: string;

  @ApiPropertyOptional({ example: '📖' })
  @IsOptional()
  @IsString()
  icon?: string;

  @ApiPropertyOptional({ example: '#10b981' })
  @IsOptional()
  @IsString()
  colorHex?: string;

  @ApiPropertyOptional({ enum: HabitCategory, example: HabitCategory.AMAL })
  @IsOptional()
  @IsEnum(HabitCategory)
  category?: HabitCategory;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(500)
  targetCount?: number;

  @ApiPropertyOptional({ example: 'glasses' })
  @IsOptional()
  @IsString()
  @MaxLength(40)
  unitLabel?: string;

  @ApiPropertyOptional({ example: 'Daily' })
  @IsOptional()
  @IsString()
  @MaxLength(40)
  goalPeriod?: string;

  @ApiPropertyOptional({ example: [0, 1, 2, 3, 4, 5, 6] })
  @IsOptional()
  @IsArray()
  repeatDays?: number[];

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  reminderEnabled?: boolean;

  @ApiPropertyOptional({ example: '07:00 AM' })
  @IsOptional()
  @IsString()
  reminderTime?: string;
}
