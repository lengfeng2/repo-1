import { Controller, Get, Query, Res, UseGuards } from '@nestjs/common';
import { Response } from 'express';
import { ExportService } from './export.service';
import { Roles } from '../../common/decorators/roles.decorator';
import { RolesGuard } from '../../common/guards/roles.guard';

@Controller('export')
@UseGuards(RolesGuard)
@Roles('admin')
export class ExportController {
  constructor(private exportService: ExportService) {}

  @Get('daily-report')
  async exportDailyReport(@Query('date') date: string, @Res() res: Response) {
    return this.exportService.exportDailyReport(date, res);
  }

  @Get('monthly-settlement')
  async exportMonthlySettlement(@Query('month') month: string, @Res() res: Response) {
    return this.exportService.exportMonthlySettlement(month, res);
  }

  @Get('department-stats')
  async exportDepartmentStats(@Query('month') month: string, @Res() res: Response) {
    return this.exportService.exportDepartmentStats(month, res);
  }
}
