import { Controller, Get, Param, ParseUUIDPipe, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthenticatedUser, CurrentUser, JwtAuthGuard } from '../../auth/jwt.auth';
import { FinanceBrainService } from './finance-brain.service';

@ApiTags('Finance Brain')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('brain')
export class BrainController {
  constructor(private readonly brainService: FinanceBrainService) {}

  @Get('state')
  getState(@CurrentUser() user: AuthenticatedUser) {
    return this.brainService.getState(user.userId);
  }

  @Post('synthesize')
  async synthesize(@CurrentUser() user: AuthenticatedUser) {
    await this.brainService.synthesize(user.userId);
    return this.brainService.getState(user.userId);
  }

  @Post('signals/:id/accept')
  accept(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe()) id: string,
  ) {
    return this.brainService.acceptSignal(user.userId, id);
  }

  @Post('signals/:id/dismiss')
  dismiss(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe()) id: string,
  ) {
    return this.brainService.dismissSignal(user.userId, id);
  }
}
