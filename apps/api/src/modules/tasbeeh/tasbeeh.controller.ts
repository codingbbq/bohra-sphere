import { Controller, Get, Post, Body } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { TasbeehService } from './tasbeeh.service';
import { TasbeehCompletionPayload } from '@bohra-sphere/shared-types';

@ApiTags('Tasbeeh')
@Controller('tasbeeh')
export class TasbeehController {
  constructor(private readonly tasbeehService: TasbeehService) {}

  @Get('catalog')
  @ApiOperation({ summary: 'Get all available tasbeeh sets with occasion tags' })
  getCatalog() {
    return this.tasbeehService.getCatalog();
  }

  @Get('today')
  @ApiOperation({ summary: 'Get curated Tasbeeh of the Day' })
  getToday() {
    return this.tasbeehService.getTasbeehOfTheDay();
  }

  @Post('complete')
  @ApiOperation({ summary: 'Log a completed tasbeeh session, update streaks and Noor Points' })
  recordCompletion(@Body() payload: TasbeehCompletionPayload) {
    return this.tasbeehService.recordCompletion(payload);
  }
}
