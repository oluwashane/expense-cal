import { IngestionChannel, IngestionStatus, LifeBucket } from '@expense-cal/shared';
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

export interface ProposedLedgerFlow {
  description: string;
  amount: string;
  currency: string;
  debitAccountId: string;
  debitAccountName: string;
  creditAccountId: string;
  creditAccountName: string;
  lifeBucket: LifeBucket | null;
  confidence: number;
  rationale: string;
}

@Entity({ name: 'ingestion_drafts' })
@Index(['userId', 'status'])
export class IngestionDraftEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ name: 'user_id', type: 'uuid' })
  userId: string;

  @ManyToOne(() => UserEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: UserEntity;

  @Column({ type: 'varchar', length: 32 })
  channel: IngestionChannel;

  @Column({ type: 'varchar', length: 24, default: IngestionStatus.PENDING_REVIEW })
  status: IngestionStatus;

  @Column({ name: 'raw_input', type: 'text' })
  rawInput: string;

  @Column({ type: 'varchar', length: 32 })
  provider: string;

  @Column({ type: 'double precision', default: 0.85 })
  confidence: number;

  @Column({ name: 'fingerprint', type: 'varchar', length: 64 })
  fingerprint: string;

  @Column({ name: 'proposed_flows', type: 'jsonb', default: () => "'[]'::jsonb" })
  proposedFlows: ProposedLedgerFlow[];

  @Column({ name: 'posted_transaction_ids', type: 'jsonb', default: () => "'[]'::jsonb" })
  postedTransactionIds: string[];

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
