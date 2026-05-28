import { Controller, Get, Put, Param, Body, UseGuards, Request } from '@nestjs/common';
import { MealConfigService } from './meal-config.service';
import { Roles } from '../../common/decorators/roles.decorator';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Public } from '../../common/decorators/public.decorator';

@Controller('meal-configs')
export class MealConfigController {
  constructor(private mealConfigService: MealConfigService) {}

  @Public()
  @Get()
  findAll() {
    return this.mealConfigService.findAll();
  }

  @UseGuards(RolesGuard)
  @Roles('admin')
  @Put(':id')
  update(@Param('id') id: string, @Body() updates: Partial<any>, @Request() req) {
    return this.mealConfigService.update(parseInt(id), updates, req.user.id);
  }
}
