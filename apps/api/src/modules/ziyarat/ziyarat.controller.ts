import { Body, Controller, Delete, Get, Param, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { ZiyaratRegion } from '@bohra-sphere/shared-types';
import { CreateZiyaratVisitDto } from './dto/create-ziyarat-visit.dto';
import { ZiyaratService } from './ziyarat.service';

@ApiTags('Ziyarat & Safar Passport')
@Controller('ziyarat')
export class ZiyaratController {
  constructor(private readonly ziyaratService: ZiyaratService) {}

  @Get('sites')
  @ApiOperation({ summary: 'List worldwide Dawoodi Bohra Ziyarat shrines & Mazars' })
  @ApiQuery({ name: 'region', required: false, example: 'GUJARAT' })
  getSites(@Query('region') region?: ZiyaratRegion) {
    return this.ziyaratService.getSites(region);
  }

  @Get('upcoming-urus')
  @ApiOperation({ summary: 'Get next 5 upcoming Urus dates with exact day countdowns' })
  @ApiQuery({ name: 'limit', required: false, type: Number, example: 5 })
  getUpcomingUrus(@Query('limit') limit?: string) {
    return this.ziyaratService.getUpcomingUrus(limit ? parseInt(limit, 10) : 5);
  }

  @Get('passport')
  @ApiOperation({
    summary: 'Get user Safar Passport visit history, stats, and unlocked badges',
  })
  getPassport() {
    return this.ziyaratService.getPassportOverview();
  }

  @Post('visits')
  @ApiOperation({ summary: 'Log a Ziyarat visit & earn a Safar Passport stamp + Noor Points' })
  logVisit(@Body() dto: CreateZiyaratVisitDto) {
    return this.ziyaratService.logVisit(dto);
  }

  @Delete('visits/:id')
  @ApiOperation({ summary: 'Delete a logged Ziyarat visit' })
  deleteVisit(@Param('id') id: string) {
    return this.ziyaratService.deleteVisit(id);
  }
}
