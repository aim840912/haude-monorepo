import { Module } from '@nestjs/common';
import { FarmToursService } from './farm-tours.service';
import { NotificationsModule } from '../notifications/notifications.module';
import {
  FarmToursController,
  AdminFarmToursController,
} from './farm-tours.controller';

@Module({
  imports: [NotificationsModule],
  controllers: [FarmToursController, AdminFarmToursController],
  providers: [FarmToursService],
  exports: [FarmToursService],
})
export class FarmToursModule {}
