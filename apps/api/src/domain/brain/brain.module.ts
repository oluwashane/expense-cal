import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AccountsModule } from '../accounts/accounts.module';
import { AnalyticsModule } from '../analytics/analytics.module';
import { AiMemoryEntity } from '../analytics/entities/ai-memory.entity';
import { BudgetsModule } from '../budgets/budgets.module';
import { BrainCriticService } from './brain-critic.service';
import { BrainController } from './brain.controller';
import { BrainProfileEntity } from './entities/brain-profile.entity';
import { BrainSignalEntity } from './entities/brain-signal.entity';
import { FinanceBrainService } from './finance-brain.service';

@Module({
  imports: [
    AccountsModule,
    BudgetsModule,
    AnalyticsModule,
    TypeOrmModule.forFeature([BrainProfileEntity, BrainSignalEntity, AiMemoryEntity]),
  ],
  controllers: [BrainController],
  providers: [BrainCriticService, FinanceBrainService],
  exports: [FinanceBrainService],
})
export class BrainModule {}
