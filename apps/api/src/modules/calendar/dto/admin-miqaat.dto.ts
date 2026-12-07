import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { MiqaatCategory, MiqaatImportance } from '@bohra-sphere/shared-types';

const MIQAAT_CATEGORIES: MiqaatCategory[] = [
  'MILAD',
  'URUS',
  'EID',
  'ASHARA',
  'MIQAAT',
  'AYYAM',
];

const MIQAAT_IMPORTANCE: MiqaatImportance[] = ['MAJOR', 'SIGNIFICANT', 'OBSERVANCE'];

export class UpsertAdminMiqaatDto {
  @ApiPropertyOptional({ example: 'milad-syedna-mufaddal-saifuddin' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  slug?: string;

  @ApiProperty({ example: 'Milad Mubarak Syedna Mufaddal Saifuddin TUS' })
  @IsString()
  @MinLength(2)
  @MaxLength(180)
  title!: string;

  @ApiPropertyOptional({ example: '20th Shawwal al-Mukarram · 53rd Dai al-Mutlaq' })
  @IsOptional()
  @IsString()
  @MaxLength(260)
  subtitle?: string;

  @ApiPropertyOptional({
    example: null,
    nullable: true,
    description: 'Null for annual recurring Misri day; set e.g. 1448 for year-specific observance',
  })
  @IsOptional()
  @IsInt()
  @Min(1300)
  @Max(1600)
  hijriYear?: number | null;

  @ApiProperty({ example: 10 })
  @IsInt()
  @Min(1)
  @Max(12)
  hijriMonth!: number;

  @ApiProperty({ example: 20 })
  @IsInt()
  @Min(1)
  @Max(30)
  hijriDay!: number;

  @ApiPropertyOptional({
    example: null,
    nullable: true,
    description: 'Optional exact Gregorian YYYY-MM-DD override for one-off community announcements',
  })
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'overrideGregorianIso must be YYYY-MM-DD' })
  overrideGregorianIso?: string | null;

  @ApiProperty({ enum: MIQAAT_CATEGORIES, example: 'MILAD' })
  @IsIn(MIQAAT_CATEGORIES)
  category!: MiqaatCategory;

  @ApiProperty({ enum: MIQAAT_IMPORTANCE, example: 'MAJOR' })
  @IsIn(MIQAAT_IMPORTANCE)
  importance!: MiqaatImportance;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({
    example: 'Global Milad Mubarak celebrations, Majlis-e-Shukr, and khushi gatherings across jamaats.',
  })
  @IsOptional()
  @IsString()
  @MaxLength(4000)
  description?: string;

  @ApiPropertyOptional({
    example: 'Recite Salawat 100x, attend Milad Majlis, and offer Najwa & Shukr.',
  })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  recommendedAmal?: string;

  @ApiPropertyOptional({ example: 'tasbeeh-panjetan' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  linkedTasbeehId?: string;

  @ApiPropertyOptional({ example: 'raudat-tahera-mumbai' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  linkedZiyaratSlug?: string;

  @ApiPropertyOptional({
    example: 'Internal admin prep: Spotlight Salawat tasbeeh & publish Mubarak greeting banner 2 days prior.',
  })
  @IsOptional()
  @IsString()
  @MaxLength(4000)
  adminPrepNotes?: string;
}

export class PatchAdminMiqaatDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(180)
  title?: string;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(260)
  subtitle?: string | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsInt()
  @Min(1300)
  @Max(1600)
  hijriYear?: number | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(12)
  hijriMonth?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(30)
  hijriDay?: number;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'overrideGregorianIso must be YYYY-MM-DD' })
  overrideGregorianIso?: string | null;

  @ApiPropertyOptional({ enum: MIQAAT_CATEGORIES })
  @IsOptional()
  @IsIn(MIQAAT_CATEGORIES)
  category?: MiqaatCategory;

  @ApiPropertyOptional({ enum: MIQAAT_IMPORTANCE })
  @IsOptional()
  @IsIn(MIQAAT_IMPORTANCE)
  importance?: MiqaatImportance;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(4000)
  description?: string | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  recommendedAmal?: string | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  linkedTasbeehId?: string | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  linkedZiyaratSlug?: string | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(4000)
  adminPrepNotes?: string | null;
}
