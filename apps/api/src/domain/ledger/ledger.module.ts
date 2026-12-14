import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AccountsModule } from '../accounts/accounts.module';
import { AccountEntity } from '../accounts/entities/account.entity';
import { UserEntity } from '../../auth/entities/user.entity';
import { FxModule } from '../fx/fx.module';
import { LedgerEntryEntity } from './entities/ledger-entry.entity';
import { LedgerTransactionEntity } from './entities/ledger-transaction.entity';
import { LedgerController } from './ledger.controller';
import { LedgerService } from './ledger.service';

@Module({
  imports: [
    AccountsModule,
    FxModule,
    TypeOrmModule.forFeature([
      LedgerTransactionEntity,
      LedgerEntryEntity,
      AccountEntity,
      UserEntity,
    ]),
  ],
  controllers: [LedgerController],
  providers: [LedgerService],
  exports: [LedgerService],
})
export class LedgerModule {}
