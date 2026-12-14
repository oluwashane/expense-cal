import { WorkspaceWidgetType } from '@expense-cal/shared';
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

@Entity({ name: 'workspace_widgets' })
@Index(['userId', 'isActive', 'position'])
export class WorkspaceWidgetEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ name: 'user_id', type: 'uuid' })
  userId: string;

  @ManyToOne(() => UserEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: UserEntity;

  @Column({ name: 'widget_type', type: 'varchar', length: 32 })
  widgetType: WorkspaceWidgetType;

  @Column({ type: 'varchar', length: 120 })
  title: string;

  @Column({ name: 'col_span', type: 'int', default: 1 })
  colSpan: number;

  @Column({ type: 'int', default: 0 })
  position: number;

  @Column({ name: 'config_json', type: 'jsonb', default: () => "'{}'::jsonb" })
  configJson: Record<string, unknown>;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive: boolean;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
