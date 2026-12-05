import { Module } from '@nestjs/common';
import { TasbeehController } from './tasbeeh.controller';
import { TasbeehService } from './tasbeeh.service';

@Module({
  controllers: [TasbeehController],
  providers: [TasbeehService],
  exports: [TasbeehService],
})
export class TasbeehModule {}
