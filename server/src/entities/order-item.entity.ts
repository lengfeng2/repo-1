import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Order } from './order.entity';
import { Dish } from './dish.entity';

@Entity('order_items')
export class OrderItem {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'order_id' })
  orderId: number;

  @Column({ name: 'dish_id' })
  dishId: number;

  @Column({ name: 'dish_name' })
  dishName: string;

  @Column({ default: 1 })
  quantity: number;

  @Column({ type: 'float' })
  price: number;

  @ManyToOne(() => Order, (order) => order.items)
  @JoinColumn({ name: 'order_id' })
  order: Order;

  @ManyToOne(() => Dish, (dish) => dish.orderItems)
  @JoinColumn({ name: 'dish_id' })
  dish: Dish;
}
