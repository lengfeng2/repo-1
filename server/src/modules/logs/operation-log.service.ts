import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { OperationLog } from '../../entities/operation-log.entity';

@Injectable()
export class OperationLogService {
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
    const logEntry = this.logRepository.create(data);
    return this.logRepository.save(logEntry);
  }
}
