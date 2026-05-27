import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SubsidyAccount } from '../../entities/subsidy-account.entity';
import { Transaction } from '../../entities/transaction.entity';
import { User } from '../../entities/user.entity';
import { OperationLogService } from '../logs/operation-log.service';

function stripPassword(account: any): any {
  if (!account) return account;
  const result = { ...account };
  if (result.user) {
    const { password, ...userWithoutPassword } = result.user;
    result.user = userWithoutPassword;
  }
  return result;
}

@Injectable()
export class SubsidyService {
  constructor(
    @InjectRepository(SubsidyAccount)
    private accountRepository: Repository<SubsidyAccount>,
    @InjectRepository(Transaction)
    private transactionRepository: Repository<Transaction>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
    private operationLogService: OperationLogService,
  ) {}

  async getAccount(userId: number) {
    const account = await this.accountRepository.findOne({
      where: { userId },
      relations: ['user'],
    });
    if (!account) {
      throw new NotFoundException('Subsidy account not found');
    }
    return stripPassword(account);
  }

  async getAllAccounts(query: { page?: number; limit?: number }) {
    const { page = 1, limit = 20 } = query;

    const [items, total] = await this.accountRepository.findAndCount({
      relations: ['user'],
      order: { id: 'ASC' },
      skip: (page - 1) * limit,
      take: limit,
    });

    return {
      items: items.map(stripPassword),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async recharge(userId: number, amount: number, operatorId?: number) {
    if (amount <= 0) {
      throw new BadRequestException('Recharge amount must be positive');
    }

    const account = await this.accountRepository.findOne({
      where: { userId },
    });
    if (!account) {
      throw new NotFoundException('Subsidy account not found');
    }

    account.balance += amount;
    account.lastRechargeAt = new Date();
    await this.accountRepository.save(account);

    const transaction = this.transactionRepository.create({
      accountId: account.id,
      type: 'recharge',
      amount,
      description: `Recharge of ${amount} by admin`,
    });
    await this.transactionRepository.save(transaction);

    await this.operationLogService.log({
      userId: operatorId,
      action: 'recharge',
      module: 'subsidy',
      detail: `Recharged account ${userId} with ${amount}`,
    });

    const result = await this.accountRepository.findOne({
      where: { userId },
      relations: ['user'],
    });
    return stripPassword(result);
  }

  async setMonthlyAllowance(allowance: number, department?: string) {
    if (department) {
      await this.accountRepository
        .createQueryBuilder('account')
        .update(SubsidyAccount)
        .set({ monthlyAllowance: allowance })
        .where('userId IN (SELECT id FROM users WHERE department = :department)', { department })
        .execute();
    } else {
      await this.accountRepository
        .createQueryBuilder('account')
        .update(SubsidyAccount)
        .set({ monthlyAllowance: allowance })
        .execute();
    }

    return { message: 'Monthly allowance updated successfully' };
  }

  async getTransactions(userId: number, isAdmin: boolean, query: { page?: number; limit?: number }) {
    const { page = 1, limit = 20 } = query;

    const qb = this.transactionRepository.createQueryBuilder('transaction')
      .leftJoinAndSelect('transaction.account', 'account');

    if (!isAdmin) {
      qb.andWhere('account.userId = :userId', { userId });
    }

    qb.orderBy('transaction.createdAt', 'DESC')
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

  async getDepartmentSummary() {
    const accounts = await this.accountRepository.find({
      relations: ['user'],
    });

    const deptMap = new Map<string, {
      department: string;
      totalBalance: number;
      totalAllowance: number;
      employeeCount: number;
    }>();

    for (const account of accounts) {
      if (!account.user) continue;
      const dept = account.user.department || '未分配';
      if (!deptMap.has(dept)) {
        deptMap.set(dept, {
          department: dept,
          totalBalance: 0,
          totalAllowance: 0,
          employeeCount: 0,
        });
      }
      const summary = deptMap.get(dept);
      summary.totalBalance += account.balance;
      summary.totalAllowance += account.monthlyAllowance;
      summary.employeeCount += 1;
    }

    return Array.from(deptMap.values());
  }
}
