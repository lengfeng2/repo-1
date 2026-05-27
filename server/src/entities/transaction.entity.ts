import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  OneToOne,
  JoinColumn,
} from 'typeorm';
import { SubsidyAccount } from './subsidy-account.entity';
import { Order } from './order.entity';

@Entity('transactions')
export class Transaction {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'account_id' })
  accountId: number;

  @Column()
  type: string;

  @Column({ type: 'float' })
  amount: number;

  @Column({ name: 'order_id', nullable: true })
  orderId: number;

  @Column({ nullable: true })
  description: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @ManyToOne(() => SubsidyAccount, (account) => account.transactions)
  @JoinColumn({ name: 'account_id' })
  account: SubsidyAccount;

  @OneToOne(() => Order, (order) => order.transaction)
  @JoinColumn({ name: 'order_id' })
  order: Order;
}
