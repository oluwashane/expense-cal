import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FxRateSnapshotEntity } from './entities/fx-rate-snapshot.entity';
import { FxController } from './fx.controller';
import { FxService } from './fx.service';

@Module({
  imports: [TypeOrmModule.forFeature([FxRateSnapshotEntity])],
  controllers: [FxController],
  providers: [FxService],
  exports: [FxService],
})
export class FxModule {}
