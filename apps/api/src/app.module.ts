import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AccountsModule } from './domain/accounts/accounts.module';
import { AccountEntity } from './domain/accounts/entities/account.entity';
import { AuthModule } from './auth/auth.module';
import { RefreshTokenEntity } from './auth/entities/refresh-token.entity';
import { UserEntity } from './auth/entities/user.entity';
import { AiModule } from './domain/ai/ai.module';
import { IngestionDraftEntity } from './domain/ai/entities/ingestion-draft.entity';
import { AnalyticsModule } from './domain/analytics/analytics.module';
import { AiConversationEntity } from './domain/analytics/entities/ai-conversation.entity';
import { AiMemoryEntity } from './domain/analytics/entities/ai-memory.entity';
import { AiMessageEntity } from './domain/analytics/entities/ai-message.entity';
import { AutomationRuleEntity } from './domain/analytics/entities/automation-rule.entity';
import { LeakageReportEntity } from './domain/analytics/entities/leakage-report.entity';
import { RecurringObligationEntity } from './domain/analytics/entities/recurring-obligation.entity';
import { BrainModule } from './domain/brain/brain.module';
import { BrainProfileEntity } from './domain/brain/entities/brain-profile.entity';
import { BrainSignalEntity } from './domain/brain/entities/brain-signal.entity';
import { BudgetsModule } from './domain/budgets/budgets.module';
import { BudgetEntity } from './domain/budgets/entities/budget.entity';
import { FxRateSnapshotEntity } from './domain/fx/entities/fx-rate-snapshot.entity';
import { FxModule } from './domain/fx/fx.module';
import { GigEntity } from './domain/gigs/entities/gig.entity';
import { GigsModule } from './domain/gigs/gigs.module';
import { GoalEntity } from './domain/goals/entities/goal.entity';
import { GoalsModule } from './domain/goals/goals.module';
import { HealthController } from './health.controller';
import { LedgerEntryEntity } from './domain/ledger/entities/ledger-entry.entity';
import { LedgerTransactionEntity } from './domain/ledger/entities/ledger-transaction.entity';
import { LedgerModule } from './domain/ledger/ledger.module';
import { WorkspaceWidgetEntity } from './domain/workspace/entities/workspace-widget.entity';
import { WorkspaceModule } from './domain/workspace/workspace.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env', '../../.env'],
    }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres',
        url: config.get<string>(
          'DATABASE_URL',
          'postgresql://expensecal:expensecal_dev_password@localhost:5432/expensecal',
        ),
        synchronize: false,
        entities: [
          UserEntity,
          RefreshTokenEntity,
          AccountEntity,
          FxRateSnapshotEntity,
          LedgerTransactionEntity,
          LedgerEntryEntity,
          BudgetEntity,
          GigEntity,
          GoalEntity,
          IngestionDraftEntity,
          LeakageReportEntity,
          AiConversationEntity,
          AiMessageEntity,
          AiMemoryEntity,
          AutomationRuleEntity,
          RecurringObligationEntity,
          BrainProfileEntity,
          BrainSignalEntity,
          WorkspaceWidgetEntity,
        ],
      }),
    }),
    AuthModule,
    AccountsModule,
    FxModule,
    LedgerModule,
    BudgetsModule,
    GigsModule,
    GoalsModule,
    AiModule,
    AnalyticsModule,
    BrainModule,
    WorkspaceModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
