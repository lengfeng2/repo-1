import { Injectable, BadRequestException, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Order } from '../../entities/order.entity';
import { OrderItem } from '../../entities/order-item.entity';
import { DailyMenu } from '../../entities/daily-menu.entity';
import { SubsidyAccount } from '../../entities/subsidy-account.entity';
import { Transaction } from '../../entities/transaction.entity';
import { MealConfig } from '../../entities/meal-config.entity';
import { User } from '../../entities/user.entity';
import { CreateOrderDto } from './dto/create-order.dto';
import { OperationLogService } from '../logs/operation-log.service';

@Injectable()
export class OrdersService {
  constructor(
    @InjectRepository(Order)
    private orderRepository: Repository<Order>,
    @InjectRepository(OrderItem)
    private orderItemRepository: Repository<OrderItem>,
    @InjectRepository(DailyMenu)
    private dailyMenuRepository: Repository<DailyMenu>,
    @InjectRepository(SubsidyAccount)
    private subsidyAccountRepository: Repository<SubsidyAccount>,
    @InjectRepository(Transaction)
    private transactionRepository: Repository<Transaction>,
    @InjectRepository(MealConfig)
    private mealConfigRepository: Repository<MealConfig>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
    private operationLogService: OperationLogService,
  ) {}

  async create(createOrderDto: CreateOrderDto, userId: number) {
    const { date, mealType, items } = createOrderDto;

    // Check order deadline
    const mealConfig = await this.mealConfigRepository.findOne({
      where: { mealType },
    });
    if (!mealConfig) {
      throw new BadRequestException(`Meal type ${mealType} not configured`);
    }

    const now = new Date();
    const orderDate = new Date(date + 'T00:00:00');
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    if (orderDate.getTime() === today.getTime()) {
      const [hours, minutes] = mealConfig.orderDeadline.split(':').map(Number);
      const deadline = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hours, minutes, 0);
      if (now >= deadline) {
        throw new BadRequestException(
          `Order deadline for ${mealType} has passed (deadline: ${mealConfig.orderDeadline})`,
        );
      }
    }

    // Validate daily menu availability
    const dishIds = items.map((item) => item.dishId);
    const dailyMenus = await this.dailyMenuRepository.find({
      where: { date, mealType },
      relations: ['dish'],
    });

    const availableMenus = dailyMenus.filter(
      (menu) => dishIds.includes(menu.dishId) && menu.isAvailable,
    );

    if (availableMenus.length === 0) {
      throw new BadRequestException('No available dishes for this meal on the selected date');
    }

    // Calculate total price and validate quantities
    let totalPrice = 0;
    const menuMap = new Map<number, DailyMenu>();
    for (const menu of availableMenus) {
      menuMap.set(menu.dishId, menu);
    }

    for (const item of items) {
      const menu = menuMap.get(item.dishId);
      if (!menu) {
        throw new BadRequestException(`Dish ${item.dishId} is not available for this meal`);
      }
      if (menu.maxOrders && menu.currentOrders + item.quantity > menu.maxOrders) {
        throw new BadRequestException(
          `Dish ${menu.dish.name} has reached maximum orders`,
        );
      }
      totalPrice += menu.dish.price * item.quantity;
    }

    // Check subsidy account balance
    const account = await this.subsidyAccountRepository.findOne({
      where: { userId },
    });
    if (!account) {
      throw new BadRequestException('Subsidy account not found');
    }
    if (account.balance < totalPrice) {
      throw new BadRequestException(
        `Insufficient subsidy balance. Required: ${totalPrice}, Available: ${account.balance}`,
      );
    }

    // Create order
    const order = this.orderRepository.create({
      userId,
      date,
      mealType,
      status: 'ordered',
      totalPrice,
      subsidyDeducted: totalPrice,
    });
    const savedOrder = await this.orderRepository.save(order);

    // Create order items
    for (const item of items) {
      const menu = menuMap.get(item.dishId);
      const orderItem = this.orderItemRepository.create({
        orderId: savedOrder.id,
        dishId: item.dishId,
        dishName: menu.dish.name,
        quantity: item.quantity,
        price: menu.dish.price,
      });
      await this.orderItemRepository.save(orderItem);
    }

    // Deduct subsidy
    account.balance -= totalPrice;
    await this.subsidyAccountRepository.save(account);

    // Create transaction
    const transaction = this.transactionRepository.create({
      accountId: account.id,
      type: 'deduction',
      amount: totalPrice,
      orderId: savedOrder.id,
      description: `Order #${savedOrder.id} for ${mealType} on ${date}`,
    });
    await this.transactionRepository.save(transaction);

    // Increment daily menu current orders
    for (const item of items) {
      const menu = menuMap.get(item.dishId);
      menu.currentOrders += item.quantity;
      await this.dailyMenuRepository.save(menu);
    }

    await this.operationLogService.log({
      userId,
      action: 'create',
      module: 'orders',
      detail: `Order #${savedOrder.id} placed for ${mealType} on ${date}, total: ${totalPrice}`,
    });

    return this.findOne(savedOrder.id);
  }

  async cancel(orderId: number, userId: number) {
    const order = await this.orderRepository.findOne({
      where: { id: orderId },
      relations: ['items'],
    });
    if (!order) {
      throw new NotFoundException('Order not found');
    }

    if (order.userId !== userId) {
      throw new ForbiddenException('You can only cancel your own orders');
    }

    if (order.status !== 'ordered') {
      throw new BadRequestException('Order is already cancelled');
    }

    // Check cancel deadline
    const mealConfig = await this.mealConfigRepository.findOne({
      where: { mealType: order.mealType },
    });
    if (!mealConfig) {
      throw new BadRequestException('Meal config not found');
    }

    const now = new Date();
    const orderDate = new Date(order.date + 'T00:00:00');
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    if (orderDate.getTime() === today.getTime()) {
      const [hours, minutes] = mealConfig.cancelDeadline.split(':').map(Number);
      const deadline = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hours, minutes, 0);
      if (now >= deadline) {
        throw new BadRequestException(
          `Cancel deadline for ${order.mealType} has passed (deadline: ${mealConfig.cancelDeadline})`,
        );
      }
    }

    // Update order status
    order.status = 'cancelled';
    await this.orderRepository.save(order);

    // Refund subsidy
    const account = await this.subsidyAccountRepository.findOne({
      where: { userId },
    });
    if (account) {
      account.balance += order.subsidyDeducted;
      await this.subsidyAccountRepository.save(account);

      const transaction = this.transactionRepository.create({
        accountId: account.id,
        type: 'refund',
        amount: order.subsidyDeducted,
        orderId: order.id,
        description: `Refund for cancelled order #${order.id}`,
      });
      await this.transactionRepository.save(transaction);
    }

    // Decrement daily menu current orders
    const dailyMenus = await this.dailyMenuRepository.find({
      where: { date: order.date, mealType: order.mealType },
    });

    for (const item of order.items) {
      const menu = dailyMenus.find((m) => m.dishId === item.dishId);
      if (menu) {
        menu.currentOrders = Math.max(0, menu.currentOrders - item.quantity);
        await this.dailyMenuRepository.save(menu);
      }
    }

    await this.operationLogService.log({
      userId,
      action: 'cancel',
      module: 'orders',
      detail: `Order #${order.id} cancelled, refunded: ${order.subsidyDeducted}`,
    });

    return this.findOne(order.id);
  }

  async findMyOrders(userId: number, query: { page?: number; limit?: number }) {
    const { page = 1, limit = 20 } = query;

    const [items, total] = await this.orderRepository.findAndCount({
      where: { userId },
      relations: ['items'],
      order: { createdAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findAll(query: {
    page?: number;
    limit?: number;
    date?: string;
    mealType?: string;
    department?: string;
    status?: string;
  }) {
    const { page = 1, limit = 20, date, mealType, department, status } = query;

    const qb = this.orderRepository.createQueryBuilder('order')
      .leftJoinAndSelect('order.user', 'user')
      .leftJoinAndSelect('order.items', 'items');

    if (date) {
      qb.andWhere('order.date = :date', { date });
    }
    if (mealType) {
      qb.andWhere('order.mealType = :mealType', { mealType });
    }
    if (department) {
      qb.andWhere('user.department = :department', { department });
    }
    if (status) {
      qb.andWhere('order.status = :status', { status });
    }

    qb.orderBy('order.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    const [items, total] = await qb.getManyAndCount();

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findOne(id: number) {
    const order = await this.orderRepository.findOne({
      where: { id },
      relations: ['items', 'user'],
    });
    if (!order) {
      throw new NotFoundException('Order not found');
    }
    return order;
  }
}
