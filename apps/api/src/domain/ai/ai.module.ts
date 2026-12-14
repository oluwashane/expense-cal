import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserEntity } from '../../auth/entities/user.entity';
import { AccountsModule } from '../accounts/accounts.module';
import { LedgerModule } from '../ledger/ledger.module';
import { AiGatewayService } from './ai-gateway.service';
import { AiController } from './ai.controller';
import { IngestionDraftEntity } from './entities/ingestion-draft.entity';

@Module({
  imports: [
    AccountsModule,
    LedgerModule,
    TypeOrmModule.forFeature([IngestionDraftEntity, UserEntity]),
  ],
  controllers: [AiController],
  providers: [AiGatewayService],
  exports: [AiGatewayService],
})
export class AiModule {}
