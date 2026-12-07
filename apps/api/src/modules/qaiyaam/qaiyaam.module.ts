import { Module } from '@nestjs/common';
import { QaiyaamController } from './qaiyaam.controller';
import { QaiyaamService } from './qaiyaam.service';

@Module({
  controllers: [QaiyaamController],
  providers: [QaiyaamService],
  exports: [QaiyaamService],
})
export class QaiyaamModule {}
