import { Controller, Get, Post, Put, Delete, Body, Param, Query, UseGuards, Request } from '@nestjs/common';
import { DailyMenuService } from './daily-menu.service';
import { CreateDailyMenuDto } from './dto/create-daily-menu.dto';
import { Roles } from '../../common/decorators/roles.decorator';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Public } from '../../common/decorators/public.decorator';

@Controller('daily-menus')
export class DailyMenuController {
  constructor(private dailyMenuService: DailyMenuService) {}

  @Public()
  @Get()
  findAll(
    @Query('date') date?: string,
    @Query('mealType') mealType?: string,
  ) {
    return this.dailyMenuService.findAll({ date, mealType });
  }

  @UseGuards(RolesGuard)
  @Roles('admin', 'canteen_admin')
  @Post()
  create(@Body() createDailyMenuDto: CreateDailyMenuDto, @Request() req) {
    return this.dailyMenuService.create(createDailyMenuDto, req.user.id);
  }

  @UseGuards(RolesGuard)
  @Roles('admin', 'canteen_admin')
  @Put(':id')
  update(@Param('id') id: string, @Body() updates: Partial<CreateDailyMenuDto>, @Request() req) {
    return this.dailyMenuService.update(parseInt(id), updates, req.user.id);
  }

  @UseGuards(RolesGuard)
  @Roles('admin', 'canteen_admin')
  @Delete(':id')
  remove(@Param('id') id: string, @Request() req) {
    return this.dailyMenuService.remove(parseInt(id), req.user.id);
  }
}
