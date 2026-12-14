import { GigStatus } from '@expense-cal/shared';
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

export interface GigSplitRule {
  targetAccountId: string;
  label: string;
  percentage: number;
}

@Entity({ name: 'gigs' })
export class GigEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ name: 'user_id', type: 'uuid' })
  userId: string;

  @ManyToOne(() => UserEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: UserEntity;

  @Column({ name: 'client_name', type: 'varchar', length: 160 })
  clientName: string;

  @Column({ name: 'project_name', type: 'varchar', length: 200 })
  projectName: string;

  @Column({ name: 'expected_amount_minor', type: 'bigint' })
  expectedAmountMinor: string;

  @Column({ name: 'received_amount_minor', type: 'bigint', default: '0' })
  receivedAmountMinor: string;

  @Column({ type: 'varchar', length: 3 })
  currency: string;

  @Column({ type: 'varchar', length: 20, default: GigStatus.INVOICED })
  status: GigStatus;

  @Column({ name: 'due_date', type: 'timestamptz', nullable: true })
  dueDate: Date | null;

  @Column({ name: 'paid_at', type: 'timestamptz', nullable: true })
  paidAt: Date | null;

  @Column({ name: 'split_rules', type: 'jsonb', default: () => "'[]'::jsonb" })
  splitRules: GigSplitRule[];

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
