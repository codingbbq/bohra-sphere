import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { TasbeehOccasion } from '@bohra-sphere/shared-types';

const TASBEEH_OCCASIONS = ['DAILY', 'MUHARRAM', 'RAMADAN', 'FRIDAY', 'GENERAL'] as const;

export class CompleteTasbeehDto {
  @ApiProperty({ example: 'tasbeeh-panjetan' })
  @IsString()
  @MinLength(1)
  tasbeehId!: string;

  @ApiProperty({ example: 100 })
  @IsInt()
  @Min(1)
  @Max(100000)
  count!: number;

  @ApiProperty({ example: 180 })
  @IsInt()
  @Min(0)
  @Max(86400)
  durationSeconds!: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  dedicatedToMarhumId?: string;
}

export class UpsertAdminTasbeehDto {
  @ApiProperty({ example: 'Salawat ala Muhammad wa Aale Muhammad' })
  @IsString()
  @MinLength(2)
  @MaxLength(180)
  title!: string;

  @ApiProperty({ example: 'Allahumma salle ala Muhammadin wa Aale Muhammad' })
  @IsString()
  @MinLength(2)
  @MaxLength(500)
  transliteration!: string;

  @ApiPropertyOptional({ example: 'اللّهُمّ صَلّ عَلَى مُحَمّدٍ وَآلِ مُحَمّدٍ' })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  arabicText?: string;

  @ApiProperty({ example: 'O Allah, send blessings upon Muhammad and the family of Muhammad' })
  @IsString()
  @MinLength(2)
  @MaxLength(1000)
  meaning!: string;

  @ApiProperty({ example: 100 })
  @IsInt()
  @Min(1)
  @Max(10000)
  recommendedCount!: number;

  @ApiProperty({ enum: TASBEEH_OCCASIONS, example: 'DAILY' })
  @IsIn(TASBEEH_OCCASIONS)
  occasion!: TasbeehOccasion;

  @ApiPropertyOptional({ example: 300 })
  @IsOptional()
  @IsInt()
  @Min(10)
  @Max(7200)
  estimatedSeconds?: number;

  @ApiPropertyOptional({ example: false })
  @IsOptional()
  @IsBoolean()
  isFeatured?: boolean;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(9999)
  sortOrder?: number;
}

export class PatchAdminTasbeehDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(180)
  title?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(500)
  transliteration?: string;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  arabicText?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(1000)
  meaning?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(10000)
  recommendedCount?: number;

  @ApiPropertyOptional({ enum: TASBEEH_OCCASIONS })
  @IsOptional()
  @IsIn(TASBEEH_OCCASIONS)
  occasion?: TasbeehOccasion;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(10)
  @Max(7200)
  estimatedSeconds?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isFeatured?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(9999)
  sortOrder?: number;
}
