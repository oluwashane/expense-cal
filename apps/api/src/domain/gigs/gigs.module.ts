import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AutomationRuleEntity } from '../analytics/entities/automation-rule.entity';
import { LedgerModule } from '../ledger/ledger.module';
import { GigEntity } from './entities/gig.entity';
import { GigsController } from './gigs.controller';
import { GigsService } from './gigs.service';

@Module({
  imports: [LedgerModule, TypeOrmModule.forFeature([GigEntity, AutomationRuleEntity])],
  controllers: [GigsController],
  providers: [GigsService],
  exports: [GigsService],
})
export class GigsModule {}
