import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Settlement } from '../../entities/settlement.entity';
import { Order } from '../../entities/order.entity';
import { User } from '../../entities/user.entity';
import { OperationLogService } from '../logs/operation-log.service';

@Injectable()
export class SettlementService {
  constructor(
    @InjectRepository(Settlement)
    private settlementRepository: Repository<Settlement>,
    @InjectRepository(Order)
    private orderRepository: Repository<Order>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
    private operationLogService: OperationLogService,
  ) {}

  async getMonthly(month: string) {
    const settlements = await this.settlementRepository.find({
      where: { month },
      relations: ['approver'],
      order: { department: 'ASC' },
    });

    return settlements;
  }

  async generate(month: string, operatorId?: number) {
    const existing = await this.settlementRepository.findOne({
      where: { month },
    });
    if (existing) {
      throw new BadRequestException(`Settlement for ${month} already exists`);
    }

    // Get all orders for the month
    const startDate = `${month}-01`;
    const endDate = `${month}-31`;

    const orders = await this.orderRepository.createQueryBuilder('order')
      .leftJoinAndSelect('order.user', 'user')
      .where('order.date >= :startDate', { startDate })
      .andWhere('order.date <= :endDate', { endDate })
      .andWhere('order.status = :status', { status: 'ordered' })
      .getMany();

    // Group by department
    const deptMap = new Map<string, {
      totalOrders: number;
      totalAmount: number;
      totalSubsidy: number;
    }>();

    for (const order of orders) {
      const dept = order.user?.department || '未分配';
      if (!deptMap.has(dept)) {
        deptMap.set(dept, {
          totalOrders: 0,
          totalAmount: 0,
          totalSubsidy: 0,
        });
      }
      const summary = deptMap.get(dept);
      summary.totalOrders += 1;
      summary.totalAmount += order.totalPrice;
      summary.totalSubsidy += order.subsidyDeducted;
    }

    const settlements = [];
    for (const [department, data] of deptMap) {
      const settlement = this.settlementRepository.create({
        month,
        department,
        totalOrders: data.totalOrders,
        totalAmount: data.totalAmount,
        totalSubsidy: data.totalSubsidy,
        status: 'pending',
      });
      settlements.push(await this.settlementRepository.save(settlement));
    }

    await this.operationLogService.log({
      userId: operatorId,
      action: 'create',
      module: 'settlement',
      detail: `Generated settlement for ${month}, ${settlements.length} departments`,
    });

    return settlements;
  }

  async approve(id: number, operatorId?: number) {
    const settlement = await this.settlementRepository.findOne({
      where: { id },
    });
    if (!settlement) {
      throw new NotFoundException('Settlement not found');
    }
    if (settlement.status !== 'pending') {
      throw new BadRequestException('Settlement is not in pending status');
    }

    settlement.status = 'approved';
    settlement.approvedBy = operatorId;
    settlement.approvedAt = new Date();
    await this.settlementRepository.save(settlement);

    await this.operationLogService.log({
      userId: operatorId,
      action: 'approve',
      module: 'settlement',
      detail: `Approved settlement #${id} for ${settlement.department} ${settlement.month}`,
    });

    return settlement;
  }

  async pay(id: number, operatorId?: number) {
    const settlement = await this.settlementRepository.findOne({
      where: { id },
    });
    if (!settlement) {
      throw new NotFoundException('Settlement not found');
    }
    if (settlement.status !== 'approved') {
      throw new BadRequestException('Settlement must be approved before payment');
    }

    settlement.status = 'paid';
    await this.settlementRepository.save(settlement);

    await this.operationLogService.log({
      userId: operatorId,
      action: 'pay',
      module: 'settlement',
      detail: `Marked settlement #${id} as paid for ${settlement.department} ${settlement.month}`,
    });

    return settlement;
  }

  async getDepartmentStats(month: string) {
    const startDate = `${month}-01`;
    const endDate = `${month}-31`;

    const orders = await this.orderRepository.createQueryBuilder('order')
      .leftJoinAndSelect('order.user', 'user')
      .where('order.date >= :startDate', { startDate })
      .andWhere('order.date <= :endDate', { endDate })
      .andWhere('order.status = :status', { status: 'ordered' })
      .getMany();

    const deptMap = new Map<string, {
      department: string;
      totalOrders: number;
      totalAmount: number;
      totalSubsidy: number;
      dailyBreakdown: Map<string, { date: string; totalOrders: number; totalAmount: number; totalSubsidy: number }>;
    }>();

    for (const order of orders) {
      const dept = order.user?.department || '未分配';
      if (!deptMap.has(dept)) {
        deptMap.set(dept, {
          department: dept,
          totalOrders: 0,
          totalAmount: 0,
          totalSubsidy: 0,
          dailyBreakdown: new Map(),
        });
      }
      const summary = deptMap.get(dept);
      summary.totalOrders += 1;
      summary.totalAmount += order.totalPrice;
      summary.totalSubsidy += order.subsidyDeducted;

      // Daily breakdown
      const date = order.date;
      if (!summary.dailyBreakdown.has(date)) {
        summary.dailyBreakdown.set(date, { date, totalOrders: 0, totalAmount: 0, totalSubsidy: 0 });
      }
      const daily = summary.dailyBreakdown.get(date);
      daily.totalOrders += 1;
      daily.totalAmount += order.totalPrice;
      daily.totalSubsidy += order.subsidyDeducted;
    }

    return Array.from(deptMap.values()).map((dept) => ({
      department: dept.department,
      totalOrders: dept.totalOrders,
      totalAmount: dept.totalAmount,
      totalSubsidy: dept.totalSubsidy,
      dailyBreakdown: Array.from(dept.dailyBreakdown.values()).sort((a, b) => a.date.localeCompare(b.date)),
    }));
  }
}
