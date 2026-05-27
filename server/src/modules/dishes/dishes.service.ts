import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Dish } from '../../entities/dish.entity';
import { CreateDishDto } from './dto/create-dish.dto';
import { UpdateDishDto } from './dto/update-dish.dto';
import { OperationLogService } from '../logs/operation-log.service';

@Injectable()
export class DishesService {
  constructor(
    @InjectRepository(Dish)
    private dishRepository: Repository<Dish>,
    private operationLogService: OperationLogService,
  ) {}

  async create(createDishDto: CreateDishDto, operatorId?: number) {
    const dish = this.dishRepository.create(createDishDto);
    const savedDish = await this.dishRepository.save(dish);

    await this.operationLogService.log({
      userId: operatorId,
      action: 'create',
      module: 'dishes',
      detail: `Created dish: ${savedDish.name}`,
    });

    return savedDish;
  }

  async findAll(query: {
    page?: number;
    limit?: number;
    search?: string;
    category?: string;
  }) {
    const { page = 1, limit = 20, search, category } = query;

    const qb = this.dishRepository.createQueryBuilder('dish')
      .where('dish.isAvailable = :isAvailable', { isAvailable: true });

    if (search) {
      qb.andWhere('(dish.name LIKE :search OR dish.description LIKE :search)', {
        search: `%${search}%`,
      });
    }
    if (category) {
      qb.andWhere('dish.category = :category', { category });
    }

    qb.orderBy('dish.id', 'DESC')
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
    const dish = await this.dishRepository.findOne({ where: { id } });
    if (!dish) {
      throw new NotFoundException('Dish not found');
    }
    return dish;
  }

  async update(id: number, updateDishDto: UpdateDishDto, operatorId?: number) {
    const dish = await this.dishRepository.findOne({ where: { id } });
    if (!dish) {
      throw new NotFoundException('Dish not found');
    }

    Object.assign(dish, updateDishDto);
    const savedDish = await this.dishRepository.save(dish);

    await this.operationLogService.log({
      userId: operatorId,
      action: 'update',
      module: 'dishes',
      detail: `Updated dish: ${savedDish.name}`,
    });

    return savedDish;
  }

  async remove(id: number, operatorId?: number) {
    const dish = await this.dishRepository.findOne({ where: { id } });
    if (!dish) {
      throw new NotFoundException('Dish not found');
    }

    dish.isAvailable = false;
    await this.dishRepository.save(dish);

    await this.operationLogService.log({
      userId: operatorId,
      action: 'delete',
      module: 'dishes',
      detail: `Deleted dish: ${dish.name}`,
    });

    return { message: 'Dish deleted successfully' };
  }
}
