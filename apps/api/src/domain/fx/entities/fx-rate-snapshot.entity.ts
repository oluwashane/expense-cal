import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { UserEntity } from '../../../auth/entities/user.entity';

@Entity({ name: 'fx_rate_snapshots' })
@Index(['userId', 'fromCurrency', 'toCurrency', 'effectiveAt'])
export class FxRateSnapshotEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_id', type: 'uuid' })
  userId: string;

  @ManyToOne(() => UserEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: UserEntity;

  @Column({ name: 'from_currency', type: 'varchar', length: 3 })
  fromCurrency: string;

  @Column({ name: 'to_currency', type: 'varchar', length: 3 })
  toCurrency: string;

  /** 6-decimal fixed point: 1.000000 === "1000000" */
  @Column({ name: 'rate_scaled', type: 'bigint' })
  rateScaled: string;

  @Column({ name: 'effective_at', type: 'timestamptz' })
  effectiveAt: Date;

  @Column({ type: 'varchar', length: 64, default: 'MANUAL' })
  source: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}
