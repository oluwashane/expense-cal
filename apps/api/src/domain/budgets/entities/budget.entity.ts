import { BudgetPeriod, LifeBucket } from '@expense-cal/shared';
import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { UserEntity } from '../../../auth/entities/user.entity';
import { AccountEntity } from '../../accounts/entities/account.entity';

@Entity({ name: 'budgets' })
export class BudgetEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ name: 'user_id', type: 'uuid' })
  userId: string;

  @ManyToOne(() => UserEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: UserEntity;

  @Column({ type: 'varchar', length: 120 })
  name: string;

  @Column({ name: 'life_bucket', type: 'varchar', length: 32, nullable: true })
  lifeBucket: LifeBucket | null;

  @Column({ name: 'account_id', type: 'uuid', nullable: true })
  accountId: string | null;

  @ManyToOne(() => AccountEntity, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'account_id' })
  account: AccountEntity | null;

  @Column({ type: 'varchar', length: 16, default: BudgetPeriod.MONTHLY })
  period: BudgetPeriod;

  @Column({ name: 'limit_minor', type: 'bigint' })
  limitMinor: string;

  @Column({ type: 'varchar', length: 3 })
  currency: string;

  @Column({ name: 'rollover_enabled', type: 'boolean', default: false })
  rolloverEnabled: boolean;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive: boolean;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
