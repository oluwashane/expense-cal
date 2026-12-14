import { GoalPriority } from '@expense-cal/shared';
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

@Entity({ name: 'goals' })
export class GoalEntity {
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

  @Column({ name: 'account_id', type: 'uuid' })
  accountId: string;

  @ManyToOne(() => AccountEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'account_id' })
  account: AccountEntity;

  @Column({ name: 'target_amount_minor', type: 'bigint' })
  targetAmountMinor: string;

  @Column({ type: 'varchar', length: 3 })
  currency: string;

  @Column({ name: 'target_date', type: 'timestamptz', nullable: true })
  targetDate: Date | null;

  @Column({ type: 'varchar', length: 16, default: GoalPriority.HIGH })
  priority: GoalPriority;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
