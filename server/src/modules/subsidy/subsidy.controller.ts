import { Controller, Get, Post, Body, Query, UseGuards, Request } from '@nestjs/common';
import { SubsidyService } from './subsidy.service';
import { Roles } from '../../common/decorators/roles.decorator';
import { RolesGuard } from '../../common/guards/roles.guard';

@Controller('subsidy')
@UseGuards(RolesGuard)
export class SubsidyController {
  constructor(private subsidyService: SubsidyService) {}

  @Roles('employee')
  @Get('account')
  getAccount(@Request() req) {
    return this.subsidyService.getAccount(req.user.id);
  }

  @Roles('admin')
  @Get('accounts')
  getAllAccounts(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.subsidyService.getAllAccounts({
      page: page ? parseInt(page) : undefined,
      limit: limit ? parseInt(limit) : undefined,
    });
  }

  @Roles('admin')
  @Post('recharge')
  recharge(
    @Body('userId') userId: number,
    @Body('amount') amount: number,
    @Request() req,
  ) {
    return this.subsidyService.recharge(userId, amount, req.user.id);
  }

  @Roles('admin')
  @Post('monthly-allowance')
  setMonthlyAllowance(
    @Body('allowance') allowance: number,
    @Body('department') department?: string,
  ) {
    return this.subsidyService.setMonthlyAllowance(allowance, department);
  }

  @Get('transactions')
  getTransactions(
    @Request() req,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const isAdmin = req.user.role === 'admin';
    return this.subsidyService.getTransactions(req.user.id, isAdmin, {
      page: page ? parseInt(page) : undefined,
      limit: limit ? parseInt(limit) : undefined,
    });
  }

  @Roles('admin')
  @Get('departments')
  getDepartmentSummary() {
    return this.subsidyService.getDepartmentSummary();
  }
}
