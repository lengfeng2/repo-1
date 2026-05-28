import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DailyMenu } from '../../entities/daily-menu.entity';
import { Dish } from '../../entities/dish.entity';
import { CreateDailyMenuDto } from './dto/create-daily-menu.dto';
import { OperationLogService } from '../logs/operation-log.service';

@Injectable()
export class DailyMenuService {
  constructor(
    @InjectRepository(DailyMenu)
    private dailyMenuRepository: Repository<DailyMenu>,
    @InjectRepository(Dish)
    private dishRepository: Repository<Dish>,
    private operationLogService: OperationLogService,
  ) {}

  async create(createDailyMenuDto: CreateDailyMenuDto, operatorId?: number) {
    const dish = await this.dishRepository.findOne({
      where: { id: createDailyMenuDto.dishId },
    });
    if (!dish) {
      throw new NotFoundException('Dish not found');
    }

    const menu = this.dailyMenuRepository.create(createDailyMenuDto);
    const savedMenu = await this.dailyMenuRepository.save(menu);

    await this.operationLogService.log({
      userId: operatorId,
      action: 'create',
      module: 'daily-menu',
      detail: `Added dish ${dish.name} to menu on ${createDailyMenuDto.date} ${createDailyMenuDto.mealType}`,
    });

    return this.findOne(savedMenu.id);
  }

  async findAll(query: { date?: string; mealType?: string }) {
    const { date, mealType } = query;

    const qb = this.dailyMenuRepository.createQueryBuilder('menu')
      .leftJoinAndSelect('menu.dish', 'dish');

    if (date) {
      qb.andWhere('menu.date = :date', { date });
    }
    if (mealType) {
      qb.andWhere('menu.mealType = :mealType', { mealType });
    }

    qb.orderBy('menu.mealType', 'ASC').addOrderBy('dish.name', 'ASC');

    return qb.getMany();
  }

  async findOne(id: number) {
    const menu = await this.dailyMenuRepository.findOne({
      where: { id },
      relations: ['dish'],
    });
    if (!menu) {
      throw new NotFoundException('Daily menu item not found');
    }
    return menu;
  }

  async update(id: number, updates: Partial<CreateDailyMenuDto>, operatorId?: number) {
    const menu = await this.dailyMenuRepository.findOne({
      where: { id },
      relations: ['dish'],
    });
    if (!menu) {
      throw new NotFoundException('Daily menu item not found');
    }

    Object.assign(menu, updates);
    await this.dailyMenuRepository.save(menu);

    await this.operationLogService.log({
      userId: operatorId,
      action: 'update',
      module: 'daily-menu',
      detail: `Updated daily menu item ${id}`,
    });

    return this.findOne(id);
  }

  async remove(id: number, operatorId?: number) {
    const menu = await this.dailyMenuRepository.findOne({
      where: { id },
      relations: ['dish'],
    });
    if (!menu) {
      throw new NotFoundException('Daily menu item not found');
    }

    await this.dailyMenuRepository.remove(menu);

    await this.operationLogService.log({
      userId: operatorId,
      action: 'delete',
      module: 'daily-menu',
      detail: `Removed daily menu item ${id}`,
    });

    return { message: 'Daily menu item deleted successfully' };
  }
}
