import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { ZiyaratRegion } from '@bohra-sphere/shared-types';

const SITE_REGIONS: Array<Exclude<ZiyaratRegion, 'ALL'>> = [
  'MUMBAI',
  'GUJARAT',
  'CENTRAL_INDIA',
  'YEMEN',
  'IRAQ_SHAM',
  'CAIRO',
];

export class UpsertAdminZiyaratSiteDto {
  @ApiPropertyOptional({ example: 'raudat-tahera-mumbai' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  slug?: string;

  @ApiProperty({ example: 'Raudat Tahera' })
  @IsString()
  @MinLength(2)
  @MaxLength(160)
  name!: string;

  @ApiProperty({ example: '51st & 52nd al-Dai al-Mutlaq' })
  @IsString()
  @MinLength(2)
  @MaxLength(220)
  subtitle!: string;

  @ApiProperty({ type: [String], example: ['Syedna Taher Saifuddin RA', 'Syedna Mohammed Burhanuddin RA'] })
  @IsArray()
  @IsString({ each: true })
  personalities!: string[];

  @ApiProperty({ enum: SITE_REGIONS, example: 'MUMBAI' })
  @IsIn(SITE_REGIONS)
  region!: Exclude<ZiyaratRegion, 'ALL'>;

  @ApiProperty({ example: 'Mumbai' })
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  city!: string;

  @ApiProperty({ example: 'Maharashtra' })
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  stateOrProvince!: string;

  @ApiProperty({ example: 'India' })
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  country!: string;

  @ApiProperty({ example: 18.9589 })
  @IsNumber()
  @Min(-90)
  @Max(90)
  latitude!: number;

  @ApiProperty({ example: 72.8318 })
  @IsNumber()
  @Min(-180)
  @Max(180)
  longitude!: number;

  @ApiPropertyOptional({ example: 200 })
  @IsOptional()
  @IsInt()
  @Min(25)
  @Max(5000)
  geofenceRadiusMeters?: number;

  @ApiProperty({ example: 3 })
  @IsInt()
  @Min(1)
  @Max(12)
  urusHijriMonth!: number;

  @ApiProperty({ example: 16 })
  @IsInt()
  @Min(1)
  @Max(30)
  urusHijriDay!: number;

  @ApiProperty({ example: 'Urus Mubarak Syedna Mohammed Burhanuddin RA' })
  @IsString()
  @MinLength(2)
  @MaxLength(220)
  urusTitle!: string;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  syncUrusToCalendar?: boolean;

  @ApiProperty({ type: [String] })
  @IsArray()
  @IsString({ each: true })
  heroImages!: string[];

  @ApiPropertyOptional({ example: '#1b4d3e' })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  accentColor?: string;

  @ApiProperty({ example: 'Makrana white marble mausoleum inlaid with entire Quran in gold leaf.' })
  @IsString()
  @MinLength(2)
  @MaxLength(2000)
  architecturalNote!: string;

  @ApiProperty({ example: 'Constructed in Bhendi Bazaar, Mumbai, uniting Fatimid heritage and sacred calligraphy.' })
  @IsString()
  @MinLength(2)
  @MaxLength(6000)
  history!: string;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  didYouKnow?: string[];

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  amenities?: string[];

  @ApiProperty({ example: 'Open daily · 5:30 AM – 10:30 PM' })
  @IsString()
  @MaxLength(180)
  visitingHours!: string;

  @ApiPropertyOptional({ example: 50 })
  @IsOptional()
  @IsInt()
  @Min(5)
  @Max(1000)
  noorPointsReward?: number;

  @ApiPropertyOptional({ example: true })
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

export class PatchAdminZiyaratSiteDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(160)
  name?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(220)
  subtitle?: string;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  personalities?: string[];

  @ApiPropertyOptional({ enum: SITE_REGIONS })
  @IsOptional()
  @IsIn(SITE_REGIONS)
  region?: Exclude<ZiyaratRegion, 'ALL'>;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(100)
  city?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(100)
  stateOrProvince?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(100)
  country?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(-90)
  @Max(90)
  latitude?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(-180)
  @Max(180)
  longitude?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(25)
  @Max(5000)
  geofenceRadiusMeters?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(12)
  urusHijriMonth?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(30)
  urusHijriDay?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(220)
  urusTitle?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  syncUrusToCalendar?: boolean;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  heroImages?: string[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(20)
  accentColor?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  architecturalNote?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(6000)
  history?: string;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  didYouKnow?: string[];

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  amenities?: string[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(180)
  visitingHours?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(5)
  @Max(1000)
  noorPointsReward?: number;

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
