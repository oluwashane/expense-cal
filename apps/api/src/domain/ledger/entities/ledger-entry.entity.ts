import { EntryDirection, LifeBucket } from '@expense-cal/shared';
import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { AccountEntity } from '../../accounts/entities/account.entity';
import { LedgerTransactionEntity } from './ledger-transaction.entity';

@Entity({ name: 'ledger_entries' })
@Index(['accountId', 'direction'])
export class LedgerEntryEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ name: 'transaction_id', type: 'uuid' })
  transactionId: string;

  @ManyToOne(() => LedgerTransactionEntity, (tx) => tx.entries, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'transaction_id' })
  transaction: LedgerTransactionEntity;

  @Column({ name: 'account_id', type: 'uuid' })
  accountId: string;

  @ManyToOne(() => AccountEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'account_id' })
  account: AccountEntity;

  @Column({ type: 'varchar', length: 10 })
  direction: EntryDirection;

  /** Strictly positive integer minor units in the entry's native currency */
  @Column({ name: 'amount_minor', type: 'bigint' })
  amountMinor: string;

  @Column({ type: 'varchar', length: 3 })
  currency: string;

  /** Strictly positive integer minor units converted to user's base currency */
  @Column({ name: 'base_amount_minor', type: 'bigint' })
  baseAmountMinor: string;

  @Column({ name: 'base_currency', type: 'varchar', length: 3 })
  baseCurrency: string;

  /** 6-decimal fixed-point FX rate snapshot used for conversion */
  @Column({ name: 'fx_rate_scaled', type: 'bigint', default: '1000000' })
  fxRateScaled: string;

  @Column({ name: 'life_bucket', type: 'varchar', length: 32, nullable: true })
  lifeBucket: LifeBucket | null;

  @Column({ type: 'varchar', length: 240, nullable: true })
  memo: string | null;
}
