import {
  Column,
  Entity,
  JoinColumn,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { UserEntity } from '../../../auth/entities/user.entity';

@Entity({ name: 'brain_profiles' })
export class BrainProfileEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_id', type: 'uuid', unique: true })
  userId: string;

  @OneToOne(() => UserEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: UserEntity;

  @Column({ name: 'baseline_daily_burn_minor', type: 'bigint', default: '0' })
  baselineDailyBurnMinor: string;

  @Column({ name: 'average_inflow_minor', type: 'bigint', default: '0' })
  averageInflowMinor: string;

  @Column({ name: 'post_gig_spike_pct', type: 'double precision', default: 0 })
  postGigSpikePct: number;

  @Column({ name: 'cash_reconcile_hours', type: 'int', default: 72 })
  cashReconcileHours: number;

  @Column({ name: 'signals_accepted', type: 'int', default: 0 })
  signalsAccepted: number;

  @Column({ name: 'signals_dismissed', type: 'int', default: 0 })
  signalsDismissed: number;

  @Column({ name: 'last_synthesized_at', type: 'timestamptz', nullable: true })
  lastSynthesizedAt: Date | null;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
