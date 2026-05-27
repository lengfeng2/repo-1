import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { User } from './user.entity';
import { Dish } from './dish.entity';
import { Order } from './order.entity';

@Entity('ratings')
export class Rating {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'user_id' })
  userId: number;

  @Column({ name: 'dish_id' })
  dishId: number;

  @Column({ name: 'order_id' })
  orderId: number;

  @Column({ type: 'integer' })
  score: number;

  @Column({ nullable: true })
  comment: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @ManyToOne(() => User, (user) => user.ratings)
  @JoinColumn({ name: 'user_id' })
  user: User;

  @ManyToOne(() => Dish, (dish) => dish.ratings)
  @JoinColumn({ name: 'dish_id' })
  dish: Dish;

  @ManyToOne(() => Order, (order) => order.ratings)
  @JoinColumn({ name: 'order_id' })
  order: Order;
}
