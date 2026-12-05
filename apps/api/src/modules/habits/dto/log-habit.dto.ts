import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsString, Matches, Max, Min } from 'class-validator';

export class LogHabitDto {
  @ApiProperty({ example: '2026-12-05' })
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  isoDate!: string;

  @ApiProperty({ example: 1 })
  @IsInt()
  @Min(0)
  @Max(1000)
  count!: number;
}
