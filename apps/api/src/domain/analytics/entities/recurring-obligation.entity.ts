import { LifeBucket, ObligationCadence, ObligationStatus } from '@expense-cal/shared';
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

@Entity({ name: 'recurring_obligations' })
@Index(['userId', 'status'])
export class RecurringObligationEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ name: 'user_id', type: 'uuid' })
  userId: string;

  @ManyToOne(() => UserEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: UserEntity;

  @Column({ type: 'varchar', length: 140 })
  name: string;

  @Column({ name: 'amount_minor', type: 'bigint' })
  amountMinor: string;

  @Column({ type: 'varchar', length: 3 })
  currency: string;

  @Column({ type: 'varchar', length: 16, default: ObligationCadence.MONTHLY })
  cadence: ObligationCadence;

  @Column({ name: 'next_due_date', type: 'timestamptz' })
  nextDueDate: Date;

  @Column({ name: 'life_bucket', type: 'varchar', length: 32, default: LifeBucket.FIXED_OBLIGATION })
  lifeBucket: LifeBucket;

  @Column({ name: 'expense_account_id', type: 'uuid', nullable: true })
  expenseAccountId: string | null;

  @Column({ name: 'funding_account_id', type: 'uuid', nullable: true })
  fundingAccountId: string | null;

  @Column({ type: 'varchar', length: 16, default: ObligationStatus.ACTIVE })
  status: ObligationStatus;

  @Column({ name: 'last_paid_at', type: 'timestamptz', nullable: true })
  lastPaidAt: Date | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
