import { Module } from '@nestjs/common';
import { CalendarModule } from '../calendar/calendar.module';
import { EventsController } from './events.controller';
import { EventsService } from './events.service';
import { InvitationDispatcherService } from './invitation-dispatcher.service';

@Module({
  imports: [CalendarModule],
  controllers: [EventsController],
  providers: [EventsService, InvitationDispatcherService],
  exports: [EventsService],
})
export class EventsModule {}
