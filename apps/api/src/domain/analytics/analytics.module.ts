import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserEntity } from '../../auth/entities/user.entity';
import { AccountsModule } from '../accounts/accounts.module';
import { BrainSignalEntity } from '../brain/entities/brain-signal.entity';
import { BudgetsModule } from '../budgets/budgets.module';
import { FxModule } from '../fx/fx.module';
import { GigEntity } from '../gigs/entities/gig.entity';
import { GigsModule } from '../gigs/gigs.module';
import { GoalsModule } from '../goals/goals.module';
import { LedgerEntryEntity } from '../ledger/entities/ledger-entry.entity';
import { LedgerModule } from '../ledger/ledger.module';
import { WorkspaceModule } from '../workspace/workspace.module';
import { AnalyticsController } from './analytics.controller';
import { AnalyticsService } from './analytics.service';
import { AiConversationEntity } from './entities/ai-conversation.entity';
import { AiMemoryEntity } from './entities/ai-memory.entity';
import { AiMessageEntity } from './entities/ai-message.entity';
import { AutomationRuleEntity } from './entities/automation-rule.entity';
import { LeakageReportEntity } from './entities/leakage-report.entity';
import { RecurringObligationEntity } from './entities/recurring-obligation.entity';
import { ObligationsService } from './obligations.service';
import { OperatorToolDispatcher } from './operator-tool-dispatcher.service';
import { OperatorService } from './operator.service';

@Module({
  imports: [
    AccountsModule,
    LedgerModule,
    BudgetsModule,
    FxModule,
    GigsModule,
    GoalsModule,
    WorkspaceModule,
    TypeOrmModule.forFeature([
      UserEntity,
      LedgerEntryEntity,
      GigEntity,
      LeakageReportEntity,
      AiConversationEntity,
      AiMessageEntity,
      AiMemoryEntity,
      AutomationRuleEntity,
      RecurringObligationEntity,
      BrainSignalEntity,
    ]),
  ],
  controllers: [AnalyticsController],
  providers: [AnalyticsService, ObligationsService, OperatorToolDispatcher, OperatorService],
  exports: [AnalyticsService, ObligationsService, OperatorService],
})
export class AnalyticsModule {}
