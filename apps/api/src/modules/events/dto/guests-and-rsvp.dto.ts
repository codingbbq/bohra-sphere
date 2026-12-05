import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsEnum,
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { InviteChannel, RsvpStatus } from '@bohra-sphere/shared-types';

export class ImportGuestItemDto {
  @ApiProperty({ example: 'Shabbir Bhai' })
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  name!: string;

  @ApiPropertyOptional({ example: '+919820012345' })
  @IsOptional()
  @IsString()
  @MaxLength(40)
  phone?: string;
}

export class BulkImportGuestsDto {
  @ApiProperty({ type: [ImportGuestItemDto] })
  @IsArray()
  @ArrayMaxSize(500)
  @ValidateNested({ each: true })
  @Type(() => ImportGuestItemDto)
  guests!: ImportGuestItemDto[];
}

export class DispatchInvitesDto {
  @ApiProperty({ enum: InviteChannel, example: InviteChannel.CLOUD_SMS })
  @IsEnum(InviteChannel)
  channel!: InviteChannel;

  @ApiPropertyOptional({
    description: 'Updated invitation message template to persist and render',
  })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  customMessage?: string;

  @ApiPropertyOptional({
    type: [String],
    description: 'Specific guest IDs to send to (defaults to all guests with phone numbers)',
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  guestIds?: string[];

  @ApiPropertyOptional({
    default: false,
    description:
      'Set true when invites were sent directly on-device via SIM Carrier SMS or Personal WhatsApp to record SENT status',
  })
  @IsOptional()
  @IsBoolean()
  markOnly?: boolean;
}

export class SubmitPublicRsvpDto {
  @ApiProperty({ enum: [RsvpStatus.YES, RsvpStatus.NO], example: RsvpStatus.YES })
  @IsIn([RsvpStatus.YES, RsvpStatus.NO])
  status!: RsvpStatus.YES | RsvpStatus.NO;

  @ApiPropertyOptional({
    description: 'Unique per-guest token from ?t= query parameter if personalized invite',
  })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  inviteToken?: string;

  @ApiPropertyOptional({
    example: 'Mufaddal Bhai',
    description: 'Required when responding via a shared open link without inviteToken',
  })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  guestName?: string;

  @ApiPropertyOptional({
    example: '+919820099887',
    description: 'Optional phone number for deduplicating open-link RSVPs',
  })
  @IsOptional()
  @IsString()
  @MaxLength(40)
  guestPhone?: string;
}
