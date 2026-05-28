import { Controller, Get, Post, Put, Delete, Body, Param, Query, UseGuards, Request } from '@nestjs/common';
import { DishesService } from './dishes.service';
import { CreateDishDto } from './dto/create-dish.dto';
import { UpdateDishDto } from './dto/update-dish.dto';
import { Roles } from '../../common/decorators/roles.decorator';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Public } from '../../common/decorators/public.decorator';

@Controller('dishes')
export class DishesController {
  constructor(private dishesService: DishesService) {}

  @Public()
  @Get()
  findAll(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('search') search?: string,
    @Query('category') category?: string,
  ) {
    return this.dishesService.findAll({
      page: page ? parseInt(page) : undefined,
      limit: limit ? parseInt(limit) : undefined,
      search,
      category,
    });
  }

  @Public()
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.dishesService.findOne(parseInt(id));
  }

  @UseGuards(RolesGuard)
  @Roles('admin', 'canteen_admin')
  @Post()
  create(@Body() createDishDto: CreateDishDto, @Request() req) {
    return this.dishesService.create(createDishDto, req.user.id);
  }

  @UseGuards(RolesGuard)
  @Roles('admin', 'canteen_admin')
  @Put(':id')
  update(@Param('id') id: string, @Body() updateDishDto: UpdateDishDto, @Request() req) {
    return this.dishesService.update(parseInt(id), updateDishDto, req.user.id);
  }

  @UseGuards(RolesGuard)
  @Roles('admin', 'canteen_admin')
  @Delete(':id')
  remove(@Param('id') id: string, @Request() req) {
    return this.dishesService.remove(parseInt(id), req.user.id);
  }
}
