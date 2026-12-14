import {
  TransactionProvenance,
  TransactionStatus,
} from '@expense-cal/shared';
import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { UserEntity } from '../../../auth/entities/user.entity';
import { LedgerEntryEntity } from './ledger-entry.entity';

@Entity({ name: 'ledger_transactions' })
@Index(['userId', 'occurredAt'])
@Index(['userId', 'idempotencyKey'], { unique: true, where: '"idempotency_key" IS NOT NULL' })
export class LedgerTransactionEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ name: 'user_id', type: 'uuid' })
  userId: string;

  @ManyToOne(() => UserEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: UserEntity;

  @Column({ name: 'occurred_at', type: 'timestamptz' })
  occurredAt: Date;

  @Column({ type: 'varchar', length: 280 })
  description: string;

  @Column({ name: 'merchant_normalized', type: 'varchar', length: 160, nullable: true })
  merchantNormalized: string | null;

  @Column({ type: 'varchar', length: 24, default: TransactionStatus.POSTED })
  status: TransactionStatus;

  @Column({ type: 'varchar', length: 32, default: TransactionProvenance.MANUAL })
  provenance: TransactionProvenance;

  @Column({ name: 'idempotency_key', type: 'varchar', length: 128, nullable: true })
  idempotencyKey: string | null;

  @Column({ name: 'reversed_transaction_id', type: 'uuid', nullable: true })
  reversedTransactionId: string | null;

  @Column({ type: 'jsonb', nullable: true })
  metadata: Record<string, unknown> | null;

  @OneToMany(() => LedgerEntryEntity, (entry) => entry.transaction, { cascade: true })
  entries: LedgerEntryEntity[];

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}
