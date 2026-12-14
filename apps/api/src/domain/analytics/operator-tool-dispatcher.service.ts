import { BadRequestException, Injectable, NotFoundException, Optional } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  AccountType,
  BrainSignalStatus,
  formatMinorUnits,
  GigStatus,
  GoalPriority,
  LifeBucket,
  ObligationCadence,
  WorkspaceWidgetType,
} from '@expense-cal/shared';
import { Not, Repository } from 'typeorm';
import { AccountsService } from '../accounts/accounts.service';
import { BrainSignalEntity } from '../brain/entities/brain-signal.entity';
import { BudgetsService } from '../budgets/budgets.service';
import { FxService } from '../fx/fx.service';
import { GigsService } from '../gigs/gigs.service';
import { GoalsService } from '../goals/goals.service';
import { LedgerService } from '../ledger/ledger.service';
import { WorkspaceLayoutService } from '../workspace/workspace-layout.service';
import { AnalyticsService } from './analytics.service';
import { OperatorToolName, PlannedOperatorActionDto } from './dto/analytics.dto';
import { ObligationsService } from './obligations.service';
import { AiConversationEntity } from './entities/ai-conversation.entity';
import { AiMemoryEntity } from './entities/ai-memory.entity';
import { AiMessageEntity } from './entities/ai-message.entity';
import {
  AutomationActionType,
  AutomationRuleEntity,
  AutomationTriggerType,
} from './entities/automation-rule.entity';

export interface OperatorExecutionReceipt {
  tool: OperatorToolName;
  summary: string;
  status: 'EXECUTED' | 'FAILED';
  recordId?: string;
  detail: string;
}

@Injectable()
export class OperatorToolDispatcher {
  constructor(
    @InjectRepository(AiConversationEntity)
    private readonly conversationRepo: Repository<AiConversationEntity>,
    @InjectRepository(AiMessageEntity)
    private readonly messageRepo: Repository<AiMessageEntity>,
    @InjectRepository(AiMemoryEntity)
    private readonly memoryRepo: Repository<AiMemoryEntity>,
    private readonly accountsService: AccountsService,
    private readonly ledgerService: LedgerService,
    private readonly budgetsService: BudgetsService,
    private readonly gigsService: GigsService,
    private readonly goalsService: GoalsService,
    private readonly analyticsService: AnalyticsService,
    private readonly workspaceLayoutService: WorkspaceLayoutService,
    @Optional()
    @InjectRepository(BrainSignalEntity)
    private readonly brainSignalRepo?: Repository<BrainSignalEntity>,
    @Optional()
    @InjectRepository(AutomationRuleEntity)
    private readonly automationRepo?: Repository<AutomationRuleEntity>,
    @Optional()
    private readonly obligationsService?: ObligationsService,
    @Optional()
    private readonly fxService?: FxService,
  ) {}

  async executeActions(
    userId: string,
    actions: PlannedOperatorActionDto[],
    currentConversationId?: string,
  ): Promise<OperatorExecutionReceipt[]> {
    const receipts: OperatorExecutionReceipt[] = [];
    for (const action of actions) {
      try {
        const recordId = await this.dispatchTool(
          userId,
          action.tool,
          action.args,
          currentConversationId,
        );
        receipts.push({
          tool: action.tool,
          summary: action.summary,
          status: 'EXECUTED',
          recordId,
          detail: `Verified and persisted via ${action.tool}.`,
        });
      } catch (err) {
        receipts.push({
          tool: action.tool,
          summary: action.summary,
          status: 'FAILED',
          detail: err instanceof Error ? err.message : 'Execution failed',
        });
      }
    }
    return receipts;
  }

  private async dispatchTool(
    userId: string,
    tool: OperatorToolName,
    args: Record<string, unknown>,
    currentConversationId?: string,
  ): Promise<string> {
    switch (tool) {
      case 'createAccount': {
        const created = await this.accountsService.create(userId, {
          name: String(args.name ?? ''),
          type: (args.type as AccountType) ?? AccountType.BANK,
          currency: String(args.currency ?? 'NGN'),
          lifeBucket: (args.lifeBucket as LifeBucket) ?? undefined,
        });
        return created.id;
      }
      case 'archiveAccount': {
        const archived = await this.accountsService.archive(userId, String(args.accountId ?? ''));
        return archived.id;
      }
      case 'clearCustomAccounts': {
        const count = await this.accountsService.archiveCustomAccounts(userId);
        return `archived-${count}-accounts`;
      }
      case 'setAccountBalance': {
        const res = await this.ledgerService.setAccountBalance(
          userId,
          String(args.accountId ?? ''),
          String(args.targetAmount ?? '0'),
          args.memo ? String(args.memo) : undefined,
        );
        return res.transaction?.id ?? 'unchanged';
      }
      case 'resetBalancesToZero': {
        const count = await this.ledgerService.resetAssetBalancesToZero(
          userId,
          args.memo ? String(args.memo) : undefined,
        );
        return `reset-${count}-accounts`;
      }
      case 'postTransaction': {
        const tx = await this.ledgerService.quickPostFlow(userId, {
          description: String(args.description ?? 'AI Operator Entry'),
          debitAccountId: String(args.debitAccountId ?? ''),
          creditAccountId: String(args.creditAccountId ?? ''),
          amount: String(args.amount ?? ''),
          lifeBucket: (args.lifeBucket as LifeBucket) ?? undefined,
        });
        return tx.id;
      }
      case 'reverseTransaction': {
        const tx = await this.ledgerService.reverseTransaction(
          userId,
          String(args.transactionId ?? ''),
          { reason: String(args.reason ?? 'User requested reversal via AI Companion') },
        );
        return tx.id;
      }
      case 'reconcileCash': {
        const res = await this.ledgerService.reconcileCashWallet(userId, {
          cashAccountId: String(args.cashAccountId ?? ''),
          leakageExpenseAccountId: String(args.leakageExpenseAccountId ?? ''),
          countedCashAmount: String(args.countedCashAmount ?? ''),
          memo: args.memo ? String(args.memo) : undefined,
        });
        return res.transaction?.id ?? 'no-gap';
      }
      case 'createBudget': {
        const created = await this.budgetsService.create(userId, {
          name: String(args.name ?? ''),
          lifeBucket: (args.lifeBucket as LifeBucket) ?? LifeBucket.NEEDS,
          limitAmount: String(args.limitAmount ?? ''),
          currency: String(args.currency ?? 'NGN'),
          rolloverEnabled: Boolean(args.rolloverEnabled),
        });
        return created.id;
      }
      case 'updateBudget': {
        const updated = await this.budgetsService.update(userId, String(args.budgetId ?? ''), {
          name: args.name ? String(args.name) : undefined,
          limitAmount: args.limitAmount ? String(args.limitAmount) : undefined,
        });
        return updated.id;
      }
      case 'deleteBudget': {
        await this.budgetsService.deactivate(userId, String(args.budgetId ?? ''));
        return String(args.budgetId ?? '');
      }
      case 'clearAllBudgets': {
        const count = await this.budgetsService.clearAll(userId);
        return `cleared-${count}-budgets`;
      }
      case 'createGoal': {
        let accountId = String(args.accountId ?? '').trim();
        if (!accountId) {
          const balances = await this.accountsService.getBalances(userId);
          const goalAcc =
            balances.find((a) => a.type === AccountType.GOAL_SINKING_FUND) ??
            balances.find((a) => a.type === AccountType.BANK);
          accountId = goalAcc?.accountId ?? '';
        }
        const created = await this.goalsService.create(userId, {
          name: String(args.name ?? ''),
          accountId,
          targetAmount: String(args.targetAmount ?? ''),
          targetDate: args.targetDate ? String(args.targetDate) : undefined,
          priority: (args.priority as GoalPriority) ?? GoalPriority.HIGH,
        });
        return created.id;
      }
      case 'updateGoal': {
        const updated = await this.goalsService.update(userId, String(args.goalId ?? ''), {
          name: args.name ? String(args.name) : undefined,
          targetAmount: args.targetAmount ? String(args.targetAmount) : undefined,
          priority: args.priority ? (args.priority as GoalPriority) : undefined,
        });
        return updated.id;
      }
      case 'deleteGoal': {
        await this.goalsService.delete(userId, String(args.goalId ?? ''));
        return String(args.goalId ?? '');
      }
      case 'clearAllGoals': {
        const count = await this.goalsService.clearAll(userId);
        return `cleared-${count}-goals`;
      }
      case 'contributeGoal': {
        const tx = await this.goalsService.contribute(userId, String(args.goalId ?? ''), {
          sourceAccountId: String(args.sourceAccountId ?? ''),
          amount: String(args.amount ?? ''),
          memo: args.memo ? String(args.memo) : undefined,
        });
        return tx.id;
      }
      case 'createGig': {
        const created = await this.gigsService.create(userId, {
          clientName: String(args.clientName ?? ''),
          projectName: String(args.projectName ?? ''),
          expectedAmount: String(args.expectedAmount ?? ''),
          currency: String(args.currency ?? 'NGN'),
        });
        return created.id;
      }
      case 'updateGig': {
        const updated = await this.gigsService.update(userId, String(args.gigId ?? ''), {
          clientName: args.clientName ? String(args.clientName) : undefined,
          projectName: args.projectName ? String(args.projectName) : undefined,
          expectedAmount: args.expectedAmount ? String(args.expectedAmount) : undefined,
          status: args.status ? (args.status as GigStatus) : undefined,
        });
        return updated.id;
      }
      case 'deleteGig': {
        await this.gigsService.delete(userId, String(args.gigId ?? ''));
        return String(args.gigId ?? '');
      }
      case 'clearAllGigs': {
        const count = await this.gigsService.clearAll(userId);
        return `cleared-${count}-gigs`;
      }
      case 'markGigPaid': {
        const res = await this.gigsService.markPaid(userId, String(args.gigId ?? ''), {
          destinationAccountId: String(args.destinationAccountId ?? ''),
          incomeAccountId: String(args.incomeAccountId ?? ''),
        });
        return res.transaction.id;
      }
      case 'addWidget': {
        const created = await this.workspaceLayoutService.addWidget(userId, {
          widgetType: args.widgetType as WorkspaceWidgetType,
          title: args.title ? String(args.title) : undefined,
          colSpan: args.colSpan === 2 ? 2 : 1,
          configJson:
            args.configJson && typeof args.configJson === 'object'
              ? (args.configJson as Record<string, unknown>)
              : undefined,
        });
        return created.id;
      }
      case 'updateWidget': {
        const updated = await this.workspaceLayoutService.updateWidget(
          userId,
          String(args.widgetId ?? ''),
          {
            title: args.title ? String(args.title) : undefined,
            colSpan: args.colSpan === 2 ? 2 : args.colSpan === 1 ? 1 : undefined,
            position: typeof args.position === 'number' ? args.position : undefined,
            configJson:
              args.configJson && typeof args.configJson === 'object'
                ? (args.configJson as Record<string, unknown>)
                : undefined,
          },
        );
        return updated.id;
      }
      case 'removeWidget': {
        if (args.widgetId) {
          await this.workspaceLayoutService.removeWidgetById(userId, String(args.widgetId));
          return String(args.widgetId);
        }
        await this.workspaceLayoutService.removeWidgetByType(
          userId,
          args.widgetType as WorkspaceWidgetType,
        );
        return String(args.widgetType ?? '');
      }
      case 'resetWorkspace': {
        await this.workspaceLayoutService.resetWorkspace(userId);
        return 'workspace-reset';
      }
      case 'forgetMemory': {
        const mem = await this.memoryRepo.findOne({
          where: { id: String(args.memoryId ?? ''), userId },
        });
        if (!mem) throw new NotFoundException('Memory record not found.');
        mem.isActive = false;
        await this.memoryRepo.save(mem);
        return mem.id;
      }
      case 'clearAllMemories': {
        const res = await this.memoryRepo.update({ userId, isActive: true }, { isActive: false });
        return `cleared-${res.affected ?? 0}-memories`;
      }
      case 'clearAllBrainSignals': {
        if (!this.brainSignalRepo) return 'cleared-0-signals';
        const res = await this.brainSignalRepo.update(
          { userId, status: BrainSignalStatus.ACTIVE },
          { status: BrainSignalStatus.DISMISSED },
        );
        return `cleared-${res.affected ?? 0}-signals`;
      }
      case 'clearOtherConversations': {
        const where = currentConversationId
          ? { userId, id: Not(currentConversationId) }
          : { userId };
        const res = await this.conversationRepo.delete(where);
        return `cleared-${res.affected ?? 0}-conversations`;
      }
      case 'createAutomationRule': {
        if (!this.automationRepo) return 'no-automation-repo';
        const saved = await this.automationRepo.save(
          this.automationRepo.create({
            userId,
            name: String(args.name ?? 'Custom Autopilot Rule').slice(0, 140),
            triggerType: (args.triggerType as AutomationTriggerType) || 'ON_INCOME',
            actionType: (args.actionType as AutomationActionType) || 'ROUTE_PERCENT_TO_ACCOUNT',
            configJson:
              args.configJson && typeof args.configJson === 'object'
                ? (args.configJson as Record<string, unknown>)
                : {},
            isActive: true,
          }),
        );
        return saved.id;
      }
      case 'deleteAutomationRule': {
        if (!this.automationRepo) return String(args.ruleId ?? '');
        const rule = await this.automationRepo.findOne({
          where: { id: String(args.ruleId ?? ''), userId },
        });
        if (!rule) throw new NotFoundException('Automation rule not found.');
        rule.isActive = false;
        await this.automationRepo.save(rule);
        return rule.id;
      }
      case 'clearAllAutomationRules': {
        if (!this.automationRepo) return 'cleared-0-rules';
        const res = await this.automationRepo.update({ userId, isActive: true }, { isActive: false });
        return `cleared-${res.affected ?? 0}-rules`;
      }
      case 'createRecurringObligation': {
        if (!this.obligationsService) return 'no-obligations-service';
        const created = await this.obligationsService.create(userId, {
          name: String(args.name ?? 'Recurring Bill'),
          amount: String(args.amount ?? '0'),
          currency: args.currency ? String(args.currency) : undefined,
          cadence: (args.cadence as ObligationCadence) || ObligationCadence.MONTHLY,
          nextDueDate: args.nextDueDate ? String(args.nextDueDate) : undefined,
          lifeBucket: (args.lifeBucket as LifeBucket) || LifeBucket.FIXED_OBLIGATION,
          expenseAccountId: args.expenseAccountId ? String(args.expenseAccountId) : undefined,
          fundingAccountId: args.fundingAccountId ? String(args.fundingAccountId) : undefined,
        });
        return created.id;
      }
      case 'markObligationPaid': {
        if (!this.obligationsService) return 'no-obligations-service';
        const paid = await this.obligationsService.markPaid(
          userId,
          String(args.obligationId ?? ''),
          {
            fundingAccountId: args.fundingAccountId ? String(args.fundingAccountId) : undefined,
            expenseAccountId: args.expenseAccountId ? String(args.expenseAccountId) : undefined,
          },
        );
        return paid.transactionId;
      }
      case 'deleteRecurringObligation': {
        if (!this.obligationsService) return String(args.obligationId ?? '');
        await this.obligationsService.archive(userId, String(args.obligationId ?? ''));
        return String(args.obligationId ?? '');
      }
      case 'recordFxRate': {
        if (!this.fxService) return 'no-fx-service';
        const saved = await this.fxService.recordRate(userId, {
          fromCurrency: String(args.fromCurrency ?? 'USD'),
          toCurrency: String(args.toCurrency ?? 'NGN'),
          rate: String(args.rate ?? '1'),
          source: 'AI_OPERATOR',
        });
        return saved.id;
      }
      case 'activateSurvivalMode':
        return this.runSurvivalMode(userId);
      case 'undoLastAction':
        return this.runUndoLastAction(userId);
      case 'clearEverything':
        return this.runClearEverything(userId);
      default:
        throw new BadRequestException(`Unsupported tool: ${String(tool)}`);
    }
  }

  private async runSurvivalMode(userId: string): Promise<string> {
    const [nw, budgets, leakage] = await Promise.all([
      this.ledgerService.getNetWorthSummary(userId),
      this.budgetsService.listWithActuals(userId),
      this.analyticsService.getLeakageSummary(userId, 30),
    ]);
    let pausedWants = 0;
    for (const b of budgets) {
      if (b.lifeBucket === LifeBucket.WANTS || b.lifeBucket === LifeBucket.LEAKAGE_IMPULSE) {
        await this.budgetsService.deactivate(userId, b.id);
        pausedWants += 1;
      }
    }
    const liquidMinor = BigInt(nw.breakdown.bankMinor) + BigInt(nw.breakdown.cashWalletMinor);
    const dailyBurnMinor =
      BigInt(leakage.totalExpenseMinor) > 0n ? BigInt(leakage.totalExpenseMinor) / 30n : 500_000n;
    const runwayDays = dailyBurnMinor > 0n ? Number(liquidMinor / dailyBurnMinor) : 0;

    const widget = await this.workspaceLayoutService.addWidget(userId, {
      widgetType: WorkspaceWidgetType.CUSTOM_CARD,
      title: 'SURVIVAL MODE — Cash Runway',
      colSpan: 2,
      configJson: {
        summary: `Emergency lockdown active. ${pausedWants} non-essential Wants/Leakage budget(s) paused to protect liquid cash.`,
        items: [
          {
            label: 'Liquid Cash (Bank + Wallet)',
            value: formatMinorUnits(liquidMinor.toString(), nw.baseCurrency),
            tone: 'accent',
          },
          {
            label: 'Estimated Daily Burn',
            value: formatMinorUnits(dailyBurnMinor.toString(), nw.baseCurrency),
            tone: 'danger',
          },
          {
            label: 'Cash Runway Remaining',
            value: `${runwayDays} days`,
            tone: runwayDays < 30 ? 'danger' : 'success',
          },
        ],
      },
    });
    return widget.id;
  }

  private async runUndoLastAction(userId: string): Promise<string> {
    const lastAssistant = await this.messageRepo.findOne({
      where: { userId, role: 'ASSISTANT' },
      order: { createdAt: 'DESC' },
    });
    const receipts = (lastAssistant?.receiptsJson ?? []) as OperatorExecutionReceipt[];
    const executed = receipts.filter((r) => r.status === 'EXECUTED' && r.recordId);
    let undone = 0;
    for (const r of [...executed].reverse()) {
      try {
        if (
          r.tool === 'postTransaction' ||
          r.tool === 'setAccountBalance' ||
          r.tool === 'contributeGoal' ||
          r.tool === 'reconcileCash'
        ) {
          await this.ledgerService.reverseTransaction(userId, r.recordId!, {
            reason: '1-command undo via AI Companion',
          });
          undone += 1;
        } else if (r.tool === 'addWidget') {
          await this.workspaceLayoutService.removeWidgetById(userId, r.recordId!);
          undone += 1;
        } else if (r.tool === 'createGoal') {
          await this.goalsService.delete(userId, r.recordId!);
          undone += 1;
        } else if (r.tool === 'createBudget') {
          await this.budgetsService.deactivate(userId, r.recordId!);
          undone += 1;
        } else if (r.tool === 'createGig') {
          await this.gigsService.delete(userId, r.recordId!);
          undone += 1;
        } else if (r.tool === 'createAutomationRule' && this.automationRepo) {
          await this.automationRepo.update({ id: r.recordId!, userId }, { isActive: false });
          undone += 1;
        } else if (r.tool === 'createRecurringObligation' && this.obligationsService) {
          await this.obligationsService.archive(userId, r.recordId!);
          undone += 1;
        }
      } catch {
        // Skip items already undone or deleted
      }
    }
    return `undone-${undone}-actions`;
  }

  private async runClearEverything(userId: string): Promise<string> {
    const [txs, goals, budgets, gigs, customAccounts] = await Promise.all([
      this.ledgerService.resetAssetBalancesToZero(userId, 'Full system reset via clearEverything'),
      this.goalsService.clearAll(userId),
      this.budgetsService.clearAll(userId),
      this.gigsService.clearAll(userId),
      this.accountsService.archiveCustomAccounts(userId),
      this.workspaceLayoutService.resetWorkspace(userId),
      this.memoryRepo.update({ userId, isActive: true }, { isActive: false }),
      this.automationRepo
        ? this.automationRepo.update({ userId, isActive: true }, { isActive: false })
        : Promise.resolve(),
      this.brainSignalRepo
        ? this.brainSignalRepo.update(
            { userId, status: BrainSignalStatus.ACTIVE },
            { status: BrainSignalStatus.DISMISSED },
          )
        : Promise.resolve(),
    ]);
    return `wiped(tx:${txs},g:${goals},b:${budgets},gig:${gigs},acc:${customAccounts})`;
  }
}
