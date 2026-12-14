import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthenticatedUser, CurrentUser, JwtAuthGuard } from '../../auth/jwt.auth';
import { AnalyticsService } from './analytics.service';
import {
  CreateConversationDto,
  CreateObligationDto,
  ExecuteActionPlanDto,
  GenerateAuditDto,
  MarkObligationPaidDto,
  OperatorCommandDto,
} from './dto/analytics.dto';
import { ObligationsService } from './obligations.service';
import { OperatorService } from './operator.service';

@ApiTags('Analytics & AI Financial Operator')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('analytics')
export class AnalyticsController {
  constructor(
    private readonly analyticsService: AnalyticsService,
    private readonly obligationsService: ObligationsService,
    private readonly operatorService: OperatorService,
  ) {}

  @Get('safe-to-spend')
  getSafeToSpend(@CurrentUser() user: AuthenticatedUser) {
    return this.obligationsService.getSafeToSpendSummary(user.userId);
  }

  @Get('obligations')
  listObligations(@CurrentUser() user: AuthenticatedUser) {
    return this.obligationsService.list(user.userId);
  }

  @Post('obligations')
  createObligation(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateObligationDto,
  ) {
    return this.obligationsService.create(user.userId, dto);
  }

  @Post('obligations/:id/pay')
  markObligationPaid(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: MarkObligationPaidDto,
  ) {
    return this.obligationsService.markPaid(user.userId, id, dto);
  }

  @Delete('obligations/:id')
  archiveObligation(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe()) id: string,
  ) {
    return this.obligationsService.archive(user.userId, id);
  }

  @Get('leakage-summary')
  getLeakageSummary(
    @CurrentUser() user: AuthenticatedUser,
    @Query('days') days?: string,
  ) {
    const parsed = days ? Number.parseInt(days, 10) : 30;
    return this.analyticsService.getLeakageSummary(
      user.userId,
      Number.isNaN(parsed) ? 30 : parsed,
    );
  }

  @Get('reports')
  listReports(@CurrentUser() user: AuthenticatedUser) {
    return this.analyticsService.listReports(user.userId);
  }

  @Post('audit')
  generateAudit(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: GenerateAuditDto,
  ) {
    return this.analyticsService.generateAuditReport(user.userId, dto.periodDays ?? 30);
  }

  @Post('operator/command')
  operatorCommand(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: OperatorCommandDto,
  ) {
    return this.operatorService.handleCommand(user.userId, dto);
  }

  @Post('operator/execute')
  executeActionPlan(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: ExecuteActionPlanDto,
  ) {
    return this.operatorService.executeActions(user.userId, dto.actions);
  }

  @Get('conversations')
  listConversations(@CurrentUser() user: AuthenticatedUser) {
    return this.operatorService.listConversations(user.userId);
  }

  @Post('conversations')
  createConversation(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateConversationDto,
  ) {
    return this.operatorService.createConversation(user.userId, dto.title);
  }

  @Delete('conversations/:id')
  deleteConversation(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe()) id: string,
  ) {
    return this.operatorService.deleteConversation(user.userId, id);
  }

  @Get('chat')
  listChat(
    @CurrentUser() user: AuthenticatedUser,
    @Query('conversationId') conversationId?: string,
  ) {
    return this.operatorService.listMessages(user.userId, conversationId);
  }

  @Get('memory')
  listMemory(@CurrentUser() user: AuthenticatedUser) {
    return this.operatorService.listMemories(user.userId);
  }

  @Delete('memory/:id')
  forgetMemory(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe()) id: string,
  ) {
    return this.operatorService.forgetMemory(user.userId, id);
  }

  @Get('automations')
  listAutomations(@CurrentUser() user: AuthenticatedUser) {
    return this.operatorService.listAutomationRules(user.userId);
  }

  @Delete('automations/:id')
  deleteAutomation(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe()) id: string,
  ) {
    return this.operatorService.deleteAutomationRule(user.userId, id);
  }
}
