import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
} from 'typeorm';

@Entity('meal_configs')
export class MealConfig {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'meal_type', unique: true })
  mealType: string;

  @Column({ name: 'order_deadline' })
  orderDeadline: string;

  @Column({ name: 'cancel_deadline' })
  cancelDeadline: string;

  @Column({ name: 'subsidy_amount', type: 'float', default: 0 })
  subsidyAmount: number;

  @Column({ name: 'is_active', default: true })
  isActive: boolean;
}
