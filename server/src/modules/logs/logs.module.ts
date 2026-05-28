import { Module, Global } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LogsService } from './logs.service';
import { OperationLogService } from './operation-log.service';
import { LogsController } from './logs.controller';
import { OperationLog } from '../../entities/operation-log.entity';

@Global()
@Module({
  imports: [TypeOrmModule.forFeature([OperationLog])],
  controllers: [LogsController],
  providers: [LogsService, OperationLogService],
  exports: [LogsService, OperationLogService],
})
export class LogsModule {}
