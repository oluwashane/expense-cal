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

@Entity({ name: 'leakage_reports' })
export class LeakageReportEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ name: 'user_id', type: 'uuid' })
  userId: string;

  @ManyToOne(() => UserEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: UserEntity;

  @Column({ name: 'period_days', type: 'int', default: 30 })
  periodDays: number;

  @Column({ type: 'text' })
  summary: string;

  @Column({ name: 'metrics_json', type: 'jsonb' })
  metricsJson: Record<string, unknown>;

  @Column({ name: 'findings_json', type: 'jsonb', default: () => "'[]'::jsonb" })
  findingsJson: string[];

  @Column({ type: 'varchar', length: 32, default: 'deterministic-local' })
  provider: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}
