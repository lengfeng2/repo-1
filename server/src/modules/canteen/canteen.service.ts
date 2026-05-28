import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DailyMenu } from '../../entities/daily-menu.entity';
import { OrderItem } from '../../entities/order-item.entity';
import { Order } from '../../entities/order.entity';

@Injectable()
export class CanteenService {
  constructor(
    @InjectRepository(DailyMenu)
    private dailyMenuRepository: Repository<DailyMenu>,
    @InjectRepository(OrderItem)
    private orderItemRepository: Repository<OrderItem>,
    @InjectRepository(Order)
    private orderRepository: Repository<Order>,
  ) {}

  async getPrepSummary(date: string) {
    const orders = await this.orderRepository.find({
      where: { date, status: 'ordered' },
      relations: ['items'],
    });

    const summaryMap = new Map<string, {
      mealType: string;
      dishId: number;
      dishName: string;
      totalQuantity: number;
    }>();

    for (const order of orders) {
      for (const item of order.items) {
        const key = `${order.mealType}_${item.dishId}`;
        if (!summaryMap.has(key)) {
          summaryMap.set(key, {
            mealType: order.mealType,
            dishId: item.dishId,
            dishName: item.dishName,
            totalQuantity: 0,
          });
        }
        const summary = summaryMap.get(key);
        summary.totalQuantity += item.quantity;
      }
    }

    const result = Array.from(summaryMap.values());

    const grouped = {};
    for (const item of result) {
      if (!grouped[item.mealType]) {
        grouped[item.mealType] = [];
      }
      grouped[item.mealType].push({
        dishId: item.dishId,
        dishName: item.dishName,
        totalQuantity: item.totalQuantity,
      });
    }

    return {
      date,
      summary: grouped,
    };
  }

  async getMealStats(startDate: string, endDate: string, mealType?: string) {
    const qb = this.orderRepository.createQueryBuilder('order')
      .select('order.date', 'date')
      .addSelect('order.mealType', 'mealType')
      .addSelect('COUNT(*)', 'orderCount')
      .where('order.date >= :startDate', { startDate })
      .andWhere('order.date <= :endDate', { endDate })
      .andWhere('order.status = :status', { status: 'ordered' });

    if (mealType) {
      qb.andWhere('order.mealType = :mealType', { mealType });
    }

    qb.groupBy('order.date, order.mealType')
      .orderBy('order.date', 'ASC')
      .addOrderBy('order.mealType', 'ASC');

    const results = await qb.getRawMany();

    return results.map((r) => ({
      date: r.date,
      mealType: r.mealType,
      orderCount: parseInt(r.orderCount),
    }));
  }
}
