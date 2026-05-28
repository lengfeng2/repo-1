import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { CanteenService } from './canteen.service';
import { Roles } from '../../common/decorators/roles.decorator';
import { RolesGuard } from '../../common/guards/roles.guard';

@Controller('canteen')
@UseGuards(RolesGuard)
@Roles('admin', 'canteen_admin')
export class CanteenController {
  constructor(private canteenService: CanteenService) {}

  @Get('prep-summary')
  getPrepSummary(@Query('date') date: string) {
    return this.canteenService.getPrepSummary(date);
  }

  @Get('meal-stats')
  getMealStats(
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string,
    @Query('mealType') mealType?: string,
  ) {
    return this.canteenService.getMealStats(startDate, endDate, mealType);
  }
}
