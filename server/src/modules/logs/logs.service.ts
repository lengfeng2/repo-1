import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { OperationLog } from '../../entities/operation-log.entity';

@Injectable()
export class LogsService {
  constructor(
    @InjectRepository(OperationLog)
    private logRepository: Repository<OperationLog>,
  ) {}

  async log(data: {
    userId?: number;
    action: string;
    module: string;
    detail?: string;
    ip?: string;
  }) {
    const log = this.logRepository.create(data);
    return this.logRepository.save(log);
  }

  async findAll(query: {
    page?: number;
    limit?: number;
    action?: string;
    module?: string;
    userId?: number;
    startDate?: string;
    endDate?: string;
  }) {
    const { page = 1, limit = 20, action, module, userId, startDate, endDate } = query;

    const qb = this.logRepository.createQueryBuilder('log')
      .leftJoinAndSelect('log.user', 'user');

    if (action) {
      qb.andWhere('log.action = :action', { action });
    }
    if (module) {
      qb.andWhere('log.module = :module', { module });
    }
    if (userId) {
      qb.andWhere('log.userId = :userId', { userId });
    }
    if (startDate) {
      qb.andWhere('log.created_at >= :startDate', { startDate });
    }
    if (endDate) {
      qb.andWhere('log.created_at <= :endDate', { endDate });
    }

    qb.orderBy('log.created_at', 'DESC')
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
}
