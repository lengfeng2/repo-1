import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Rating } from '../../entities/rating.entity';
import { Order } from '../../entities/order.entity';
import { CreateRatingDto } from './dto/create-rating.dto';

@Injectable()
export class RatingsService {
  constructor(
    @InjectRepository(Rating)
    private ratingRepository: Repository<Rating>,
    @InjectRepository(Order)
    private orderRepository: Repository<Order>,
  ) {}

  async create(createRatingDto: CreateRatingDto, userId: number) {
    let { orderId, dishId } = createRatingDto;

    const order = await this.orderRepository.findOne({
      where: { id: orderId },
      relations: ['items'],
    });
    if (!order) {
      throw new NotFoundException('Order not found');
    }
    if (order.userId !== userId) {
      throw new BadRequestException('You can only rate your own orders');
    }
    if (order.status !== 'ordered') {
      throw new BadRequestException('Can only rate completed orders');
    }

    // If dishId not provided, find the first unrated dish in the order
    if (!dishId) {
      const existingRatings = await this.ratingRepository.find({
        where: { userId, orderId },
      });
      const ratedDishIds = new Set(existingRatings.map((r) => r.dishId));
      const unratedItem = order.items.find((item) => !ratedDishIds.has(item.dishId));
      if (unratedItem) {
        dishId = unratedItem.dishId;
      } else {
        throw new BadRequestException('All dishes in this order have already been rated');
      }
    } else {
      const hasDish = order.items.some((item) => item.dishId === dishId);
      if (!hasDish) {
        throw new BadRequestException('Dish not found in this order');
      }
    }

    const existing = await this.ratingRepository.findOne({
      where: { userId, dishId, orderId },
    });
    if (existing) {
      throw new BadRequestException('You have already rated this dish for this order');
    }

    const rating = this.ratingRepository.create({
      ...createRatingDto,
      dishId,
      userId,
    });
    return this.ratingRepository.save(rating);
  }

  async findByDish(dishId: number) {
    const ratings = await this.ratingRepository.find({
      where: { dishId },
      relations: ['user', 'dish'],
      order: { createdAt: 'DESC' },
    });

    const averageScore = ratings.length > 0
      ? ratings.reduce((sum, r) => sum + r.score, 0) / ratings.length
      : 0;

    return {
      averageScore: Math.round(averageScore * 10) / 10,
      totalCount: ratings.length,
      ratings: ratings.map((r) => ({
        ...r,
        user: r.user ? { id: r.user.id, name: r.user.name, department: r.user.department } : null,
      })),
    };
  }

  async findAll(query: {
    page?: number;
    limit?: number;
    dishId?: number;
    userId?: number;
  }) {
    const { page = 1, limit = 20, dishId, userId } = query;

    const qb = this.ratingRepository.createQueryBuilder('rating')
      .leftJoinAndSelect('rating.user', 'user')
      .leftJoinAndSelect('rating.dish', 'dish');

    if (dishId) {
      qb.andWhere('rating.dishId = :dishId', { dishId });
    }
    if (userId) {
      qb.andWhere('rating.userId = :userId', { userId });
    }

    qb.orderBy('rating.createdAt', 'DESC')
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

  async findMyOrdersWithRatings(userId: number, rated: boolean) {
    const orders = await this.orderRepository.find({
      where: { userId, status: 'ordered' },
      relations: ['items'],
      order: { createdAt: 'DESC' },
    });

    const result = [];

    for (const order of orders) {
      const ratings = await this.ratingRepository.find({
        where: { userId, orderId: order.id },
        relations: ['dish'],
      });

      const dishIds = [...new Set(order.items.map((item) => item.dishId))];
      const ratedDishIds = new Set(ratings.map((r) => r.dishId));
      const allRated = dishIds.length > 0 && dishIds.every((id) => ratedDishIds.has(id));

      if (rated && allRated) {
        result.push({
          ...order,
          rating: ratings[0]
            ? { score: ratings[0].score, comment: ratings[0].comment, createdAt: ratings[0].createdAt }
            : null,
        });
      } else if (!rated && !allRated) {
        result.push(order);
      }
    }

    return result;
  }
}
