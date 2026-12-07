import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsEmail,
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import { AdminRole } from '@bohra-sphere/shared-types';

export class AdminLoginDto {
  @ApiProperty({ example: 'admin@bohrasphere.com' })
  @IsEmail()
  email!: string;

  @ApiProperty({ example: 'ChangeMe123!' })
  @IsString()
  @MinLength(6)
  @MaxLength(128)
  password!: string;
}

export class CreateAdminAccountDto {
  @ApiProperty({ example: 'moderator@bohrasphere.com' })
  @IsEmail()
  email!: string;

  @ApiProperty({ example: 'StrongPass123!' })
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  password!: string;

  @ApiProperty({ example: 'Jamaat Moderator' })
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  displayName!: string;

  @ApiProperty({ enum: ['ADMIN', 'SUPER_ADMIN'], default: 'ADMIN' })
  @IsIn(['ADMIN', 'SUPER_ADMIN'])
  role!: AdminRole;
}

export class UpdateAdminAccountDto {
  @ApiPropertyOptional({ example: 'Senior Moderator' })
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  displayName?: string;

  @ApiPropertyOptional({ enum: ['ADMIN', 'SUPER_ADMIN'] })
  @IsOptional()
  @IsIn(['ADMIN', 'SUPER_ADMIN'])
  role?: AdminRole;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({ example: 'UpdatedPass123!' })
  @IsOptional()
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  password?: string;
}
