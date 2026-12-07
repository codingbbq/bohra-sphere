import { Body, Controller, Get, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { CompleteTasbeehDto } from './dto/tasbeeh.dto';
import { TasbeehService } from './tasbeeh.service';

@ApiTags('Tasbeeh')
@Controller('tasbeeh')
export class TasbeehController {
  constructor(private readonly tasbeehService: TasbeehService) {}

  @Get('catalog')
  @ApiOperation({ summary: 'Get all active tasbeeh sets with occasion tags' })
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
  recordCompletion(@Body() payload: CompleteTasbeehDto) {
    return this.tasbeehService.recordCompletion(payload);
  }
}
