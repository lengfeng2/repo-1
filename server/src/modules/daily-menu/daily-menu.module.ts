import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DailyMenuController } from './daily-menu.controller';
import { DailyMenuService } from './daily-menu.service';
import { DailyMenu } from '../../entities/daily-menu.entity';
import { Dish } from '../../entities/dish.entity';

@Module({
  imports: [TypeOrmModule.forFeature([DailyMenu, Dish])],
  controllers: [DailyMenuController],
  providers: [DailyMenuService],
  exports: [DailyMenuService],
})
export class DailyMenuModule {}
