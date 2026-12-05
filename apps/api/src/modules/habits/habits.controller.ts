import { Body, Controller, Delete, Get, Param, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { CreateHabitDto } from './dto/create-habit.dto';
import { LogHabitDto } from './dto/log-habit.dto';
import { HabitsService } from './habits.service';

@ApiTags('Habits & To-Do Tracker')
@Controller('habits')
export class HabitsController {
  constructor(private readonly habitsService: HabitsService) {}

  @Get()
  @ApiOperation({ summary: 'List all active habits and their daily completion logs' })
  listHabits() {
    return this.habitsService.listHabits();
  }

  @Post()
  @ApiOperation({ summary: 'Create a new habit or daily amal / to-do' })
  createHabit(@Body() dto: CreateHabitDto) {
    return this.habitsService.createHabit(dto);
  }

  @Post(':id/log')
  @ApiOperation({ summary: 'Set or update completion count for a habit on a given date' })
  logHabit(@Param('id') id: string, @Body() dto: LogHabitDto) {
    return this.habitsService.logHabitDate(id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a habit' })
  deleteHabit(@Param('id') id: string) {
    return this.habitsService.deleteHabit(id);
  }
}
