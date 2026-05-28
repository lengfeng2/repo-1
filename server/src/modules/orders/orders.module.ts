import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { OrdersController } from './orders.controller';
import { OrdersService } from './orders.service';
import { Order } from '../../entities/order.entity';
import { OrderItem } from '../../entities/order-item.entity';
import { DailyMenu } from '../../entities/daily-menu.entity';
import { SubsidyAccount } from '../../entities/subsidy-account.entity';
import { Transaction } from '../../entities/transaction.entity';
import { MealConfig } from '../../entities/meal-config.entity';
import { User } from '../../entities/user.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Order,
      OrderItem,
      DailyMenu,
      SubsidyAccount,
      Transaction,
      MealConfig,
      User,
    ]),
  ],
  controllers: [OrdersController],
  providers: [OrdersService],
  exports: [OrdersService],
})
export class OrdersModule {}
