import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Dish } from './dish.entity';

@Entity('daily_menus')
export class DailyMenu {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  date: string;

  @Column({ name: 'meal_type' })
  mealType: string;

  @Column({ name: 'dish_id' })
  dishId: number;

  @Column({ name: 'max_orders', nullable: true })
  maxOrders: number;

  @Column({ name: 'current_orders', default: 0 })
  currentOrders: number;

  @Column({ name: 'is_available', default: true })
  isAvailable: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @ManyToOne(() => Dish, (dish) => dish.dailyMenus)
  @JoinColumn({ name: 'dish_id' })
  dish: Dish;
}
