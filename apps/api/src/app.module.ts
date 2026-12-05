import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './prisma/prisma.module';
import { HealthModule } from './modules/health/health.module';
import { PrayerTimesModule } from './modules/prayer-times/prayer-times.module';
import { TasbeehModule } from './modules/tasbeeh/tasbeeh.module';
import { CalendarModule } from './modules/calendar/calendar.module';
import { HabitsModule } from './modules/habits/habits.module';
import { ZiyaratModule } from './modules/ziyarat/ziyarat.module';
import { EventsModule } from './modules/events/events.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env', '../../.env'],
    }),
    PrismaModule,
    HealthModule,
    PrayerTimesModule,
    TasbeehModule,
    CalendarModule,
    HabitsModule,
    ZiyaratModule,
    EventsModule,
  ],
})
export class AppModule {}
