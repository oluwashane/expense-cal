import 'reflect-metadata';
import * as fs from 'fs';
import * as path from 'path';
import { DataSource } from 'typeorm';

// Load apps/api/.env first, falling back to root .env for TypeORM CLI invocations
const candidateEnvPaths = [
  path.resolve(__dirname, '../../.env'),
  path.resolve(__dirname, '../../../../.env'),
];
for (const envPath of candidateEnvPaths) {
  if (!process.env.DATABASE_URL && fs.existsSync(envPath)) {
    const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
    for (const line of lines) {
      const match = line.match(/^DATABASE_URL=(.+)$/);
      if (match) {
        process.env.DATABASE_URL = match[1].trim();
        break;
      }
    }
  }
}
import { AccountEntity } from '../domain/accounts/entities/account.entity';
import { RefreshTokenEntity } from '../auth/entities/refresh-token.entity';
import { UserEntity } from '../auth/entities/user.entity';
import { IngestionDraftEntity } from '../domain/ai/entities/ingestion-draft.entity';
import { AiConversationEntity } from '../domain/analytics/entities/ai-conversation.entity';
import { AiMemoryEntity } from '../domain/analytics/entities/ai-memory.entity';
import { AiMessageEntity } from '../domain/analytics/entities/ai-message.entity';
import { AutomationRuleEntity } from '../domain/analytics/entities/automation-rule.entity';
import { LeakageReportEntity } from '../domain/analytics/entities/leakage-report.entity';
import { RecurringObligationEntity } from '../domain/analytics/entities/recurring-obligation.entity';
import { BrainProfileEntity } from '../domain/brain/entities/brain-profile.entity';
import { BrainSignalEntity } from '../domain/brain/entities/brain-signal.entity';
import { BudgetEntity } from '../domain/budgets/entities/budget.entity';
import { FxRateSnapshotEntity } from '../domain/fx/entities/fx-rate-snapshot.entity';
import { GigEntity } from '../domain/gigs/entities/gig.entity';
import { GoalEntity } from '../domain/goals/entities/goal.entity';
import { LedgerEntryEntity } from '../domain/ledger/entities/ledger-entry.entity';
import { LedgerTransactionEntity } from '../domain/ledger/entities/ledger-transaction.entity';
import { WorkspaceWidgetEntity } from '../domain/workspace/entities/workspace-widget.entity';
import { InitialLedgerCore1733680000000 } from './migrations/1733680000000-InitialLedgerCore';
import { Phase2BudgetsGigsGoals1733700000000 } from './migrations/1733700000000-Phase2BudgetsGigsGoals';
import { Phase3AiIngestion1733720000000 } from './migrations/1733720000000-Phase3AiIngestion';
import { Phase4LeakageReports1733740000000 } from './migrations/1733740000000-Phase4LeakageReports';
import { Phase5AiMemory1733760000000 } from './migrations/1733760000000-Phase5AiMemory';
import { Phase6FinanceBrain1733780000000 } from './migrations/1733780000000-Phase6FinanceBrain';
import { Phase7AdaptiveScreens1733800000000 } from './migrations/1733800000000-Phase7AdaptiveScreens';
import { Phase8Conversations1733820000000 } from './migrations/1733820000000-Phase8Conversations';
import { Phase9AutomationRules1733840000000 } from './migrations/1733840000000-Phase9AutomationRules';
import { Phase10SafeToSpendObligations1733860000000 } from './migrations/1733860000000-Phase10SafeToSpendObligations';

export const AppDataSource = new DataSource({
  type: 'postgres',
  url:
    process.env.DATABASE_URL ??
    'postgresql://expensecal:expensecal_dev_password@localhost:5432/expensecal',
  synchronize: false,
  logging: process.env.NODE_ENV === 'development',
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
  migrations: [
    InitialLedgerCore1733680000000,
    Phase2BudgetsGigsGoals1733700000000,
    Phase3AiIngestion1733720000000,
    Phase4LeakageReports1733740000000,
    Phase5AiMemory1733760000000,
    Phase6FinanceBrain1733780000000,
    Phase7AdaptiveScreens1733800000000,
    Phase8Conversations1733820000000,
    Phase9AutomationRules1733840000000,
    Phase10SafeToSpendObligations1733860000000,
  ],
});
