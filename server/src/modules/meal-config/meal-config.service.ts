import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { MealConfig } from '../../entities/meal-config.entity';
import { OperationLogService } from '../logs/operation-log.service';

@Injectable()
export class MealConfigService {
  constructor(
    @InjectRepository(MealConfig)
    private mealConfigRepository: Repository<MealConfig>,
    private operationLogService: OperationLogService,
  ) {}

  async findAll() {
    return this.mealConfigRepository.find({
      order: { id: 'ASC' },
    });
  }

  async update(id: number, updates: Partial<MealConfig>, operatorId?: number) {
    const config = await this.mealConfigRepository.findOne({ where: { id } });
    if (!config) {
      throw new NotFoundException('Meal config not found');
    }

    Object.assign(config, updates);
    await this.mealConfigRepository.save(config);

    await this.operationLogService.log({
      userId: operatorId,
      action: 'update',
      module: 'meal-config',
      detail: `Updated meal config: ${config.mealType}`,
    });

    return config;
  }
}
