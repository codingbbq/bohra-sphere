import { Module } from '@nestjs/common';
import { CalendarModule } from '../calendar/calendar.module';
import { AdminZiyaratController } from './admin-ziyarat.controller';
import { ZiyaratController } from './ziyarat.controller';
import { ZiyaratService } from './ziyarat.service';

@Module({
  imports: [CalendarModule],
  controllers: [ZiyaratController, AdminZiyaratController],
  providers: [ZiyaratService],
  exports: [ZiyaratService],
})
export class ZiyaratModule {}
