import { Module } from '@nestjs/common';
import { AdminTasbeehController } from './admin-tasbeeh.controller';
import { TasbeehController } from './tasbeeh.controller';
import { TasbeehService } from './tasbeeh.service';

@Module({
  controllers: [TasbeehController, AdminTasbeehController],
  providers: [TasbeehService],
  exports: [TasbeehService],
})
export class TasbeehModule {}
