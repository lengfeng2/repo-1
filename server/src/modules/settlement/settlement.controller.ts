import { Controller, Get, Post, Put, Param, Query, UseGuards, Request } from '@nestjs/common';
import { SettlementService } from './settlement.service';
import { Roles } from '../../common/decorators/roles.decorator';
import { RolesGuard } from '../../common/guards/roles.guard';

@Controller('settlement')
@UseGuards(RolesGuard)
@Roles('admin')
export class SettlementController {
  constructor(private settlementService: SettlementService) {}

  @Get('monthly')
  getMonthly(@Query('month') month: string) {
    return this.settlementService.getMonthly(month);
  }

  @Post('generate')
  generate(@Query('month') month: string, @Request() req) {
    return this.settlementService.generate(month, req.user.id);
  }

  @Put(':id/approve')
  approve(@Param('id') id: string, @Request() req) {
    return this.settlementService.approve(parseInt(id), req.user.id);
  }

  @Put(':id/pay')
  pay(@Param('id') id: string, @Request() req) {
    return this.settlementService.pay(parseInt(id), req.user.id);
  }

  @Get('department-stats')
  getDepartmentStats(@Query('month') month: string) {
    return this.settlementService.getDepartmentStats(month);
  }
}
