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
import { AiConversationEntity } from './ai-conversation.entity';

@Entity({ name: 'ai_messages' })
@Index(['userId', 'createdAt'])
export class AiMessageEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ name: 'user_id', type: 'uuid' })
  userId: string;

  @ManyToOne(() => UserEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: UserEntity;

  @Index()
  @Column({ name: 'conversation_id', type: 'uuid', nullable: true })
  conversationId: string | null;

  @ManyToOne(() => AiConversationEntity, { onDelete: 'CASCADE', nullable: true })
  @JoinColumn({ name: 'conversation_id' })
  conversation: AiConversationEntity | null;

  @Column({ type: 'varchar', length: 16 })
  role: 'USER' | 'ASSISTANT';

  @Column({ type: 'text' })
  content: string;

  @Column({ type: 'varchar', length: 32, nullable: true })
  provider: string | null;

  @Column({ name: 'citations_json', type: 'jsonb', default: () => "'[]'::jsonb" })
  citationsJson: string[];

  @Column({ name: 'planned_actions_json', type: 'jsonb', default: () => "'[]'::jsonb" })
  plannedActionsJson: Array<{ tool: string; summary: string; args: Record<string, unknown> }>;

  @Column({ name: 'receipts_json', type: 'jsonb', default: () => "'[]'::jsonb" })
  receiptsJson: Array<{
    tool: string;
    summary: string;
    status: 'EXECUTED' | 'FAILED';
    recordId?: string;
    detail: string;
  }>;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}
