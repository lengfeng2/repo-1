import { Controller, Get, Post, Body, Param, Query, UseGuards, Request } from '@nestjs/common';
import { RatingsService } from './ratings.service';
import { CreateRatingDto } from './dto/create-rating.dto';
import { Roles } from '../../common/decorators/roles.decorator';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Public } from '../../common/decorators/public.decorator';

@Controller('ratings')
@UseGuards(RolesGuard)
export class RatingsController {
  constructor(private ratingsService: RatingsService) {}

  @Roles('employee')
  @Post()
  create(@Body() createRatingDto: CreateRatingDto, @Request() req) {
    return this.ratingsService.create(createRatingDto, req.user.id);
  }

  @Roles('employee')
  @Get('my-ratings')
  findMyRatings(@Request() req) {
    return this.ratingsService.findMyOrdersWithRatings(req.user.id, true);
  }

  @Roles('employee')
  @Get('unrated')
  findUnrated(@Request() req) {
    return this.ratingsService.findMyOrdersWithRatings(req.user.id, false);
  }

  @Public()
  @Get('dish/:dishId')
  findByDish(@Param('dishId') dishId: string) {
    return this.ratingsService.findByDish(parseInt(dishId));
  }

  @Roles('admin')
  @Get()
  findAll(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('dishId') dishId?: string,
    @Query('userId') userId?: string,
  ) {
    return this.ratingsService.findAll({
      page: page ? parseInt(page) : undefined,
      limit: limit ? parseInt(limit) : undefined,
      dishId: dishId ? parseInt(dishId) : undefined,
      userId: userId ? parseInt(userId) : undefined,
    });
  }
}
