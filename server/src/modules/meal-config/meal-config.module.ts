import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MealConfigController } from './meal-config.controller';
import { MealConfigService } from './meal-config.service';
import { MealConfig } from '../../entities/meal-config.entity';

@Module({
  imports: [TypeOrmModule.forFeature([MealConfig])],
  controllers: [MealConfigController],
  providers: [MealConfigService],
  exports: [MealConfigService],
})
export class MealConfigModule {}
