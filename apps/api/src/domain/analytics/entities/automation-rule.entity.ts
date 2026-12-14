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

export type AutomationTriggerType = 'ON_GIG_PAID' | 'ON_INCOME' | 'ON_EXPENSE' | 'DAILY_BURN_ALERT';
export type AutomationActionType = 'ROUTE_PERCENT_TO_ACCOUNT' | 'ALERT_THRESHOLD' | 'LOCK_WANTS_BUDGET';

@Entity({ name: 'automation_rules' })
@Index(['userId', 'isActive'])
export class AutomationRuleEntity {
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

  @Column({ name: 'trigger_type', type: 'varchar', length: 32 })
  triggerType: AutomationTriggerType;

  @Column({ name: 'action_type', type: 'varchar', length: 32 })
  actionType: AutomationActionType;

  @Column({ name: 'config_json', type: 'jsonb', default: () => "'{}'::jsonb" })
  configJson: Record<string, unknown>;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive: boolean;

  @Column({ name: 'last_triggered_at', type: 'timestamptz', nullable: true })
  lastTriggeredAt: Date | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
