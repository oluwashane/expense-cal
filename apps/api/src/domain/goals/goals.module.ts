import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AccountsModule } from '../accounts/accounts.module';
import { AccountEntity } from '../accounts/entities/account.entity';
import { LedgerModule } from '../ledger/ledger.module';
import { GoalEntity } from './entities/goal.entity';
import { GoalsController } from './goals.controller';
import { GoalsService } from './goals.service';

@Module({
  imports: [
    AccountsModule,
    LedgerModule,
    TypeOrmModule.forFeature([GoalEntity, AccountEntity]),
  ],
  controllers: [GoalsController],
  providers: [GoalsService],
  exports: [GoalsService],
})
export class GoalsModule {}
