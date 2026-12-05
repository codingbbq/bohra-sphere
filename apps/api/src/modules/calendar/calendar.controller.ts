import { Body, Controller, Delete, Get, Param, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { getTodayIsoDate, gregorianToMisri, misriToGregorian } from '@bohra-sphere/shared-types';
import { CalendarService } from './calendar.service';
import { CreateCalendarEventDto } from './dto/create-calendar-event.dto';

@ApiTags('Calendar (Misri & Gregorian)')
@Controller('calendar')
export class CalendarController {
  constructor(private readonly calendarService: CalendarService) {}

  @Get('events')
  @ApiOperation({
    summary: 'Get merged System Miqaats and Personal Events across a date range',
  })
  @ApiQuery({ name: 'start', required: true, example: '2026-12-01' })
  @ApiQuery({ name: 'end', required: true, example: '2026-12-31' })
  @ApiQuery({ name: 'ayyam', required: false, type: Boolean })
  getEvents(
    @Query('start') start?: string,
    @Query('end') end?: string,
    @Query('ayyam') ayyam?: string,
  ) {
    const startIso = start || getTodayIsoDate();
    const endIso = end || startIso;
    return this.calendarService.getEventsInRange(startIso, endIso, ayyam === 'true');
  }

  @Get('upcoming')
  @ApiOperation({ summary: 'Get upcoming schedule of Miqaats, Waras, Birthdays & Events' })
  @ApiQuery({ name: 'from', required: false, example: '2026-12-05' })
  @ApiQuery({ name: 'days', required: false, type: Number, example: 60 })
  getUpcoming(@Query('from') from?: string, @Query('days') days?: string) {
    const numDays = days ? parseInt(days, 10) : 60;
    return this.calendarService.getUpcomingSchedule(from, numDays);
  }

  @Get('convert')
  @ApiOperation({ summary: 'Bidirectional Gregorian <-> Misri (Fatemi) date converter' })
  @ApiQuery({ name: 'isoDate', required: false, example: '2026-12-05' })
  @ApiQuery({ name: 'hijriYear', required: false, type: Number, example: 1448 })
  @ApiQuery({ name: 'hijriMonth', required: false, type: Number, example: 6 })
  @ApiQuery({ name: 'hijriDay', required: false, type: Number, example: 26 })
  convertDate(
    @Query('isoDate') isoDate?: string,
    @Query('hijriYear') hijriYear?: string,
    @Query('hijriMonth') hijriMonth?: string,
    @Query('hijriDay') hijriDay?: string,
  ) {
    if (hijriYear && hijriMonth && hijriDay) {
      const greg = misriToGregorian(
        parseInt(hijriYear, 10),
        parseInt(hijriMonth, 10),
        parseInt(hijriDay, 10),
      );
      const misri = gregorianToMisri(greg.isoDate);
      return { gregorian: greg, misri };
    }
    const targetIso = isoDate || getTodayIsoDate();
    const misri = gregorianToMisri(targetIso);
    const greg = misriToGregorian(misri.year, misri.month, misri.day);
    return { gregorian: greg, misri };
  }

  @Post('events')
  @ApiOperation({
    summary: 'Create a personal event (supports Misri, Gregorian, or Both Waras+Birthday)',
  })
  createEvent(@Body() dto: CreateCalendarEventDto) {
    return this.calendarService.createEvent(dto);
  }

  @Delete('events/:id')
  @ApiOperation({ summary: 'Delete a personal calendar event' })
  deleteEvent(@Param('id') id: string) {
    return this.calendarService.deleteEvent(id);
  }
}
