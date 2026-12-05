import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { PrayerTimesService } from './prayer-times.service';

@ApiTags('Prayer Times')
@Controller('prayer-times')
export class PrayerTimesController {
  constructor(private readonly prayerTimesService: PrayerTimesService) {}

  @Get('today')
  @ApiOperation({ summary: 'Get daily Fatemi prayer times and Hijri date' })
  @ApiQuery({ name: 'lat', required: false, type: Number, example: 19.076 })
  @ApiQuery({ name: 'lng', required: false, type: Number, example: 72.8777 })
  @ApiQuery({ name: 'date', required: false, type: String, example: '2026-11-18' })
  getToday(
    @Query('lat') lat?: string,
    @Query('lng') lng?: string,
    @Query('date') date?: string,
  ) {
    const latitude = lat ? parseFloat(lat) : 19.076;
    const longitude = lng ? parseFloat(lng) : 72.8777;
    return this.prayerTimesService.calculateDailySchedule(latitude, longitude, date);
  }
}
