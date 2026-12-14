import { Controller, Delete, Get, Param, ParseUUIDPipe, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthenticatedUser, CurrentUser, JwtAuthGuard } from '../../auth/jwt.auth';
import { WorkspaceLayoutService } from './workspace-layout.service';

@ApiTags('Adaptive Workspace')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('workspace')
export class WorkspaceController {
  constructor(private readonly workspaceService: WorkspaceLayoutService) {}

  @Get('widgets')
  listWidgets(@CurrentUser() user: AuthenticatedUser) {
    return this.workspaceService.listWidgets(user.userId);
  }

  @Delete('widgets/:id')
  removeWidget(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe()) id: string,
  ) {
    return this.workspaceService.removeWidgetById(user.userId, id);
  }

  @Post('reset')
  resetWorkspace(@CurrentUser() user: AuthenticatedUser) {
    return this.workspaceService.resetWorkspace(user.userId);
  }
}
