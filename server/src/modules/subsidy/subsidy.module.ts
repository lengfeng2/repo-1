import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SubsidyController } from './subsidy.controller';
import { SubsidyService } from './subsidy.service';
import { SubsidyAccount } from '../../entities/subsidy-account.entity';
import { Transaction } from '../../entities/transaction.entity';
import { User } from '../../entities/user.entity';

@Module({
  imports: [TypeOrmModule.forFeature([SubsidyAccount, Transaction, User])],
  controllers: [SubsidyController],
  providers: [SubsidyService],
  exports: [SubsidyService],
})
export class SubsidyModule {}
