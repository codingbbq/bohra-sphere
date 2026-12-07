import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './prisma/prisma.module';
import { AuditLogModule } from './modules/audit-log/audit-log.module';
import { AdminAuthModule } from './modules/admin-auth/admin-auth.module';
import { FeatureFlagsModule } from './modules/feature-flags/feature-flags.module';
import { HealthModule } from './modules/health/health.module';
import { PrayerTimesModule } from './modules/prayer-times/prayer-times.module';
import { TasbeehModule } from './modules/tasbeeh/tasbeeh.module';
import { CalendarModule } from './modules/calendar/calendar.module';
import { HabitsModule } from './modules/habits/habits.module';
import { ZiyaratModule } from './modules/ziyarat/ziyarat.module';
import { EventsModule } from './modules/events/events.module';
import { QaiyaamModule } from './modules/qaiyaam/qaiyaam.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env', '../../.env'],
    }),
    PrismaModule,
    AuditLogModule,
    AdminAuthModule,
    FeatureFlagsModule,
    HealthModule,
    PrayerTimesModule,
    TasbeehModule,
    CalendarModule,
    HabitsModule,
    ZiyaratModule,
    EventsModule,
    QaiyaamModule,
  ],
})
export class AppModule {}
