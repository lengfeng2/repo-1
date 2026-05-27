import { Injectable, ConflictException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { User } from '../../entities/user.entity';
import { SubsidyAccount } from '../../entities/subsidy-account.entity';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { OperationLogService } from '../logs/operation-log.service';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(SubsidyAccount)
    private subsidyAccountRepository: Repository<SubsidyAccount>,
    private operationLogService: OperationLogService,
  ) {}

  async create(createUserDto: CreateUserDto, operatorId?: number) {
    const existing = await this.userRepository.findOne({
      where: [{ username: createUserDto.username }, { employeeNo: createUserDto.employeeNo }],
    });

    if (existing) {
      throw new ConflictException('Username or employee number already exists');
    }

    const hashedPassword = await bcrypt.hash(createUserDto.password, 10);
    const user = this.userRepository.create({
      ...createUserDto,
      password: hashedPassword,
    });

    const savedUser = await this.userRepository.save(user);

    const allowanceMap = { admin: 500, canteen_admin: 400, employee: 300 };
    const account = this.subsidyAccountRepository.create({
      userId: savedUser.id,
      monthlyAllowance: allowanceMap[savedUser.role] || 300,
      balance: 0,
    });
    await this.subsidyAccountRepository.save(account);

    await this.operationLogService.log({
      userId: operatorId,
      action: 'create',
      module: 'users',
      detail: `Created user: ${savedUser.username}`,
    });

    const { password, ...result } = savedUser;
    return result;
  }

  async findAll(query: {
    page?: number;
    limit?: number;
    search?: string;
    role?: string;
  }) {
    const { page = 1, limit = 20, search, role } = query;

    const qb = this.userRepository.createQueryBuilder('user')
      .where('user.isActive = :isActive', { isActive: true });

    if (search) {
      qb.andWhere(
        '(user.username LIKE :search OR user.name LIKE :search OR user.employeeNo LIKE :search)',
        { search: `%${search}%` },
      );
    }
    if (role) {
      qb.andWhere('user.role = :role', { role });
    }

    qb.orderBy('user.id', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    const [items, total] = await qb.getManyAndCount();

    const result = items.map(({ password, ...rest }) => rest);

    return {
      items: result,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findOne(id: number) {
    const user = await this.userRepository.findOne({ where: { id } });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    const { password, ...result } = user;
    return result;
  }

  async update(id: number, updateUserDto: UpdateUserDto, operatorId?: number) {
    const user = await this.userRepository.findOne({ where: { id } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    Object.assign(user, updateUserDto);
    const savedUser = await this.userRepository.save(user);

    await this.operationLogService.log({
      userId: operatorId,
      action: 'update',
      module: 'users',
      detail: `Updated user: ${savedUser.username}`,
    });

    const { password, ...result } = savedUser;
    return result;
  }

  async remove(id: number, operatorId?: number) {
    const user = await this.userRepository.findOne({ where: { id } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    user.isActive = false;
    await this.userRepository.save(user);

    await this.operationLogService.log({
      userId: operatorId,
      action: 'delete',
      module: 'users',
      detail: `Soft deleted user: ${user.username}`,
    });

    return { message: 'User deactivated successfully' };
  }
}
