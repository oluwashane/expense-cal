import {
  BrainSignalSeverity,
  BrainSignalStatus,
  BrainSignalType,
} from '@expense-cal/shared';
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
import { PlannedOperatorActionDto } from '../../analytics/dto/analytics.dto';

@Entity({ name: 'brain_signals' })
@Index(['userId', 'status'])
export class BrainSignalEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ name: 'user_id', type: 'uuid' })
  userId: string;

  @ManyToOne(() => UserEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: UserEntity;

  @Column({ name: 'signal_type', type: 'varchar', length: 32 })
  signalType: BrainSignalType;

  @Column({ type: 'varchar', length: 16, default: BrainSignalSeverity.INFO })
  severity: BrainSignalSeverity;

  @Column({ type: 'varchar', length: 200 })
  title: string;

  @Column({ type: 'text' })
  explanation: string;

  @Column({ name: 'evidence_json', type: 'jsonb', default: () => "'[]'::jsonb" })
  evidenceJson: string[];

  @Column({ name: 'suggested_actions_json', type: 'jsonb', default: () => "'[]'::jsonb" })
  suggestedActionsJson: PlannedOperatorActionDto[];

  @Column({ name: 'critic_verified', type: 'boolean', default: true })
  criticVerified: boolean;

  @Column({ type: 'varchar', length: 16, default: BrainSignalStatus.ACTIVE })
  status: BrainSignalStatus;

  @Column({ name: 'dedupe_key', type: 'varchar', length: 128 })
  dedupeKey: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @Column({ name: 'resolved_at', type: 'timestamptz', nullable: true })
  resolvedAt: Date | null;
}
