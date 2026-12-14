import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AccountEntity } from '../accounts/entities/account.entity';
import { LedgerEntryEntity } from '../ledger/entities/ledger-entry.entity';
import { BudgetsController } from './budgets.controller';
import { BudgetsService } from './budgets.service';
import { BudgetEntity } from './entities/budget.entity';

@Module({
  imports: [TypeOrmModule.forFeature([BudgetEntity, AccountEntity, LedgerEntryEntity])],
  controllers: [BudgetsController],
  providers: [BudgetsService],
  exports: [BudgetsService],
})
export class BudgetsModule {}
