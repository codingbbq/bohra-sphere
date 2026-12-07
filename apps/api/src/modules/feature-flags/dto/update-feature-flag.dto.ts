import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import { FeatureFlagState } from '@bohra-sphere/shared-types';

export class UpdateFeatureFlagDto {
  @ApiPropertyOptional({ enum: ['ENABLED', 'ADMIN_PREVIEW', 'DISABLED'] })
  @IsOptional()
  @IsIn(['ENABLED', 'ADMIN_PREVIEW', 'DISABLED'])
  state?: FeatureFlagState;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  showOnHome?: boolean;

  @ApiPropertyOptional({
    example: 'Ziyarat check-ins are briefly undergoing scheduled maintenance.',
    nullable: true,
  })
  @IsOptional()
  @IsString()
  @MaxLength(300)
  maintenanceMessage?: string | null;
}
