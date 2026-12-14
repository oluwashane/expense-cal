import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { WorkspaceWidgetEntity } from './entities/workspace-widget.entity';
import { WorkspaceLayoutService } from './workspace-layout.service';
import { WorkspaceController } from './workspace.controller';

@Module({
  imports: [TypeOrmModule.forFeature([WorkspaceWidgetEntity])],
  controllers: [WorkspaceController],
  providers: [WorkspaceLayoutService],
  exports: [WorkspaceLayoutService],
})
export class WorkspaceModule {}
