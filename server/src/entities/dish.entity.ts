import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
} from 'typeorm';
import { DailyMenu } from './daily-menu.entity';
import { OrderItem } from './order-item.entity';
import { Rating } from './rating.entity';

@Entity('dishes')
export class Dish {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;

  @Column({ nullable: true })
  category: string;

  @Column('float')
  price: number;

  @Column({ name: 'image_url', nullable: true })
  imageUrl: string;

  @Column({ nullable: true })
  description: string;

  @Column({ name: 'is_available', default: true })
  isAvailable: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @OneToMany(() => DailyMenu, (menu) => menu.dish)
  dailyMenus: DailyMenu[];

  @OneToMany(() => OrderItem, (item) => item.dish)
  orderItems: OrderItem[];

  @OneToMany(() => Rating, (rating) => rating.dish)
  ratings: Rating[];
}
