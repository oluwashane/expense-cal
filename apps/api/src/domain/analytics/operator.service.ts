import {
  Injectable,
  Logger,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import {
  AccountType,
  formatMinorUnits,
  GoalPriority,
  LifeBucket,
  MemoryCategory,
  WorkspaceWidgetType,
} from '@expense-cal/shared';
import { Repository } from 'typeorm';
import { AccountsService } from '../accounts/accounts.service';
import { scrubFinancialPii } from '../ai/pii-scrubber.util';
import { BrainSignalEntity } from '../brain/entities/brain-signal.entity';
import { BudgetsService } from '../budgets/budgets.service';
import { FxService } from '../fx/fx.service';
import { GigsService } from '../gigs/gigs.service';
import { GoalsService } from '../goals/goals.service';
import { LedgerService } from '../ledger/ledger.service';
import { WorkspaceLayoutService } from '../workspace/workspace-layout.service';
import { AnalyticsService } from './analytics.service';
import { ObligationsService } from './obligations.service';
import {
  ALLOWED_OPERATOR_TOOLS,
  OperatorCommandDto,
  OperatorExecutionMode,
  PlannedOperatorActionDto,
} from './dto/analytics.dto';
import { AiConversationEntity } from './entities/ai-conversation.entity';
import { AiMemoryEntity } from './entities/ai-memory.entity';
import { AiMessageEntity } from './entities/ai-message.entity';
import { AutomationRuleEntity } from './entities/automation-rule.entity';
import {
  type OperatorExecutionReceipt,
  OperatorToolDispatcher,
} from './operator-tool-dispatcher.service';

export type { OperatorExecutionReceipt };

export interface OperatorCommandResponse {
  conversationId: string;
  mode: OperatorExecutionMode;
  provider: string;
  answer: string;
  citations: string[];
  plannedActions: PlannedOperatorActionDto[];
  receipts: OperatorExecutionReceipt[];
  memoriesLearned: string[];
}

@Injectable()
export class OperatorService {
  private readonly logger = new Logger(OperatorService.name);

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
    private readonly config: ConfigService,
    @Optional()
    @InjectRepository(BrainSignalEntity)
    private readonly brainSignalRepo?: Repository<BrainSignalEntity>,
    @Optional()
    @InjectRepository(AutomationRuleEntity)
    private readonly automationRepo?: Repository<AutomationRuleEntity>,
    @Optional()
    private readonly toolDispatcher?: OperatorToolDispatcher,
    @Optional()
    private readonly obligationsService?: ObligationsService,
    @Optional()
    private readonly fxService?: FxService,
  ) {}

  private getDispatcher(): OperatorToolDispatcher {
    return (
      this.toolDispatcher ??
      new OperatorToolDispatcher(
        this.conversationRepo,
        this.messageRepo,
        this.memoryRepo,
        this.accountsService,
        this.ledgerService,
        this.budgetsService,
        this.gigsService,
        this.goalsService,
        this.analyticsService,
        this.workspaceLayoutService,
        this.brainSignalRepo,
        this.automationRepo,
        this.obligationsService,
        this.fxService,
      )
    );
  }

  async listConversations(userId: string): Promise<AiConversationEntity[]> {
    return this.conversationRepo.find({
      where: { userId },
      order: { updatedAt: 'DESC' },
      take: 50,
    });
  }

  async createConversation(userId: string, title?: string): Promise<AiConversationEntity> {
    const conv = this.conversationRepo.create({
      userId,
      title: (title?.trim() || 'New Conversation').slice(0, 160),
    });
    return this.conversationRepo.save(conv);
  }

  async deleteConversation(userId: string, conversationId: string): Promise<{ success: true }> {
    const conv = await this.conversationRepo.findOne({
      where: { id: conversationId, userId },
    });
    if (!conv) {
      throw new NotFoundException('Conversation not found.');
    }
    await this.conversationRepo.remove(conv);
    return { success: true };
  }

  async listMessages(userId: string, conversationId?: string): Promise<AiMessageEntity[]> {
    if (
      !conversationId ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(conversationId)
    ) {
      return [];
    }
    const recent = await this.messageRepo.find({
      where: { userId, conversationId },
      order: { createdAt: 'DESC' },
      take: 50,
    });
    return recent.reverse();
  }

  async listMemories(userId: string): Promise<AiMemoryEntity[]> {
    return this.memoryRepo.find({
      where: { userId, isActive: true },
      order: { createdAt: 'DESC' },
      take: 50,
    });
  }

  async forgetMemory(userId: string, memoryId: string): Promise<{ success: true }> {
    const mem = await this.memoryRepo.findOne({ where: { id: memoryId, userId } });
    if (!mem) {
      throw new NotFoundException('Memory record not found.');
    }
    mem.isActive = false;
    await this.memoryRepo.save(mem);
    return { success: true };
  }

  async listAutomationRules(userId: string): Promise<AutomationRuleEntity[]> {
    if (!this.automationRepo) return [];
    return this.automationRepo.find({
      where: { userId, isActive: true },
      order: { createdAt: 'DESC' },
      take: 30,
    });
  }

  async deleteAutomationRule(userId: string, ruleId: string): Promise<{ success: true }> {
    if (!this.automationRepo) return { success: true };
    const rule = await this.automationRepo.findOne({ where: { id: ruleId, userId } });
    if (!rule) {
      throw new NotFoundException('Automation rule not found.');
    }
    rule.isActive = false;
    await this.automationRepo.save(rule);
    return { success: true };
  }

  async handleCommand(
    userId: string,
    dto: OperatorCommandDto,
  ): Promise<OperatorCommandResponse> {
    const mode = dto.executionMode ?? OperatorExecutionMode.AUTONOMOUS;
    const scrubbedPrompt = scrubFinancialPii(dto.prompt.trim());

    // 1. Resolve or auto-create conversation thread & persist user message
    const autoTitle = scrubbedPrompt.slice(0, 64) + (scrubbedPrompt.length > 64 ? '…' : '');
    let conversation: AiConversationEntity;
    if (dto.conversationId) {
      const existing = await this.conversationRepo.findOne({
        where: { id: dto.conversationId, userId },
      });
      if (!existing) {
        throw new NotFoundException('Conversation not found.');
      }
      if (existing.title === 'New Conversation') {
        existing.title = autoTitle;
      }
      existing.updatedAt = new Date();
      conversation = await this.conversationRepo.save(existing);
    } else {
      conversation = await this.conversationRepo.save(
        this.conversationRepo.create({ userId, title: autoTitle }),
      );
    }

    const userMessage = await this.messageRepo.save(
      this.messageRepo.create({
        userId,
        conversationId: conversation.id,
        role: 'USER',
        content: scrubbedPrompt,
        provider: null,
        citationsJson: [],
        plannedActionsJson: [],
        receiptsJson: [],
      }),
    );

    // 2. Gather 100% deterministic ground-truth context + persistent memory + thread chat + current widgets
    const [
      netWorth,
      balances,
      budgets,
      goals,
      gigs,
      leakage,
      activeMemories,
      recentMessages,
      activeWidgets,
      recentTxs,
      activeAutomations,
      safeToSpend,
      obligations,
    ] = await Promise.all([
      this.ledgerService.getNetWorthSummary(userId),
      this.accountsService.getBalances(userId),
      this.budgetsService.listWithActuals(userId),
      this.goalsService.listWithProgress(userId),
      this.gigsService.list(userId),
      this.analyticsService.getLeakageSummary(userId, 30),
      this.listMemories(userId),
      this.listMessages(userId, conversation.id),
      this.workspaceLayoutService.listWidgets(userId),
      typeof this.ledgerService.listTransactions === 'function'
        ? this.ledgerService.listTransactions(userId, 10)
        : Promise.resolve([]),
      this.listAutomationRules(userId),
      this.obligationsService ? this.obligationsService.getSafeToSpendSummary(userId) : Promise.resolve(null),
      this.obligationsService ? this.obligationsService.list(userId) : Promise.resolve([]),
    ]);

    const preCitations = [
      `Net Worth: ${formatMinorUnits(netWorth.netWorthMinor, netWorth.baseCurrency)}`,
      ...(safeToSpend
        ? [
            `Safe-to-Spend Today: ${formatMinorUnits(safeToSpend.safeToSpendTodayMinor, safeToSpend.baseCurrency)}`,
            `Runway: ${safeToSpend.runwayDays}d (Score ${safeToSpend.healthScore}/100)`,
          ]
        : []),
      `30d Inflow: ${formatMinorUnits(leakage.totalInflowMinor, leakage.baseCurrency)}`,
      `30d Expense: ${formatMinorUnits(leakage.totalExpenseMinor, leakage.baseCurrency)}`,
      `30d Leakage: ${formatMinorUnits(leakage.totalLeakageMinor, leakage.baseCurrency)}`,
    ];

    // 3. Plan actions & extract durable financial memories
    const plan = await this.planWithProviderOrFallback(scrubbedPrompt, {
      baseCurrency: netWorth.baseCurrency,
      balances,
      budgets,
      goals,
      gigs,
      obligations: obligations.map((o) => ({
        id: o.id,
        name: o.name,
        amount: formatMinorUnits(o.amountMinor, o.currency),
        cadence: o.cadence,
        daysUntilDue: o.daysUntilDue,
      })),
      recentTxs: recentTxs.map((t) => ({ id: t.id, description: t.description })),
      citations: preCitations,
      memories: activeMemories.map((m) => `[${m.category}](id=${m.id}) ${m.fact}`),
      recentChat: recentMessages.slice(-8).map((m) => `${m.role}: ${m.content}`),
      hasExistingScreen: activeWidgets.length > 0,
      activeWidgets: activeWidgets.map((w) => ({
        id: w.id,
        widgetType: w.widgetType,
        title: w.title,
        configJson: w.widgetType === WorkspaceWidgetType.CUSTOM_CARD ? w.configJson : undefined,
      })),
      automations: activeAutomations.map((r) => ({ id: r.id, name: r.name, trigger: r.triggerType })),
      userTurnCount: recentMessages.filter((m) => m.role === 'USER').length,
    });

    const verifiedActions = plan.actions.filter((a) =>
      ALLOWED_OPERATOR_TOOLS.includes(a.tool),
    );

    const receipts =
      mode === OperatorExecutionMode.AUTONOMOUS && verifiedActions.length > 0
        ? await this.executeActions(userId, verifiedActions, conversation.id)
        : [];

    // Recompute live post-action citations whenever mutations ran so UI badges reflect fresh truth
    let citations = preCitations;
    if (receipts.some((r) => r.status === 'EXECUTED')) {
      const [postNetWorth, postLeakage] = await Promise.all([
        this.ledgerService.getNetWorthSummary(userId),
        this.analyticsService.getLeakageSummary(userId, 30),
      ]);
      citations = [
        `Net Worth: ${formatMinorUnits(postNetWorth.netWorthMinor, postNetWorth.baseCurrency)}`,
        `30d Inflow: ${formatMinorUnits(postLeakage.totalInflowMinor, postLeakage.baseCurrency)}`,
        `30d Expense: ${formatMinorUnits(postLeakage.totalExpenseMinor, postLeakage.baseCurrency)}`,
        `30d Leakage: ${formatMinorUnits(postLeakage.totalLeakageMinor, postLeakage.baseCurrency)}`,
      ];
    }

    // 4. Persist any newly learned financial memories (deduplicated)
    const memoriesLearned = await this.persistNewMemories(
      userId,
      userMessage.id,
      plan.memoriesToSave,
      activeMemories,
    );

    // 5. Persist assistant message with citations & receipts
    await this.messageRepo.save(
      this.messageRepo.create({
        userId,
        conversationId: conversation.id,
        role: 'ASSISTANT',
        content: plan.answer,
        provider: plan.provider,
        citationsJson: citations,
        plannedActionsJson: verifiedActions,
        receiptsJson: receipts,
      }),
    );

    return {
      conversationId: conversation.id,
      mode,
      provider: plan.provider,
      answer: plan.answer,
      citations,
      plannedActions: verifiedActions,
      receipts,
      memoriesLearned,
    };
  }

  async executeActions(
    userId: string,
    actions: PlannedOperatorActionDto[],
    currentConversationId?: string,
  ): Promise<OperatorExecutionReceipt[]> {
    return this.getDispatcher().executeActions(userId, actions, currentConversationId);
  }

  private async persistNewMemories(
    userId: string,
    sourceMessageId: string,
    candidates: Array<{ category: MemoryCategory; fact: string }>,
    existing: AiMemoryEntity[],
  ): Promise<string[]> {
    const existingSet = new Set(existing.map((e) => e.fact.trim().toLowerCase()));
    const savedFacts: string[] = [];

    for (const item of candidates) {
      const fact = item.fact.trim();
      if (fact.length < 8 || existingSet.has(fact.toLowerCase())) {
        continue;
      }
      existingSet.add(fact.toLowerCase());
      await this.memoryRepo.save(
        this.memoryRepo.create({
          userId,
          category: Object.values(MemoryCategory).includes(item.category)
            ? item.category
            : MemoryCategory.FACT,
          fact: fact.slice(0, 400),
          confidence: 0.9,
          sourceMessageId,
          isActive: true,
        }),
      );
      savedFacts.push(fact);
    }

    return savedFacts;
  }

  private async planWithProviderOrFallback(
    prompt: string,
    ctx: {
      baseCurrency: string;
      balances: Array<{
        accountId: string;
        name: string;
        type: AccountType;
        currency: string;
        lifeBucket: LifeBucket | null;
      }>;
      budgets: Array<{ id: string; name: string }>;
      goals: Array<{ id: string; name: string; accountId: string }>;
      gigs: Array<{ id: string; clientName: string; status: string }>;
      obligations?: Array<{ id: string; name: string; amount: string; cadence: string; daysUntilDue: number }>;
      recentTxs?: Array<{ id: string; description: string }>;
      citations: string[];
      memories: string[];
      recentChat: string[];
      hasExistingScreen: boolean;
      activeWidgets?: Array<{
        id: string;
        widgetType: WorkspaceWidgetType;
        title: string;
        configJson?: Record<string, unknown>;
      }>;
      automations?: Array<{ id: string; name: string; trigger: string }>;
      userTurnCount: number;
    },
  ): Promise<{
    provider: string;
    answer: string;
    actions: PlannedOperatorActionDto[];
    memoriesToSave: Array<{ category: MemoryCategory; fact: string }>;
  }> {
    const geminiKey = this.config.get<string>('GEMINI_API_KEY', '').trim();
    const openaiKey = this.config.get<string>('OPENAI_API_KEY', '').trim();

    if (geminiKey || openaiKey) {
      try {
        return await this.planWithLlm(prompt, ctx, geminiKey, openaiKey);
      } catch (err) {
        this.logger.warn(
          `LLM operator failed; falling back to deterministic operator: ${
            err instanceof Error ? err.message : String(err)
          }`,
        );
      }
    }

    return this.planDeterministically(prompt, ctx);
  }

  private async planWithLlm(
    prompt: string,
    ctx: {
      baseCurrency: string;
      balances: Array<{ accountId: string; name: string; type: AccountType; currency: string }>;
      budgets: Array<{ id: string; name: string }>;
      goals: Array<{ id: string; name: string }>;
      gigs: Array<{ id: string; clientName: string; status: string }>;
      obligations?: Array<{ id: string; name: string; amount: string; cadence: string; daysUntilDue: number }>;
      recentTxs?: Array<{ id: string; description: string }>;
      citations: string[];
      memories: string[];
      recentChat: string[];
      hasExistingScreen: boolean;
      activeWidgets?: Array<{
        id: string;
        widgetType: WorkspaceWidgetType;
        title: string;
        configJson?: Record<string, unknown>;
      }>;
      automations?: Array<{ id: string; name: string; trigger: string }>;
      userTurnCount: number;
    },
    geminiKey: string,
    openaiKey: string,
  ) {
    const systemPrompt = [
      'You are ExpenseCal, a warm, sharp Financial Companion with FULL CONTROL over the user\'s live ledger, records, and Adaptive Screen UI.',
      'Speak naturally and concisely (1-3 sentences suitable to be spoken aloud).',
      'NEVER invent UUIDs — use ONLY the exact IDs listed below.',
      `Verified Ground Truth: ${ctx.citations.join(' | ')}`,
      `Learned User Memories: ${ctx.memories.join(' ; ') || 'None yet'}`,
      `Recent Conversation: ${ctx.recentChat.join(' || ') || 'None'}`,
      `Accounts: ${ctx.balances.map((b) => `${b.name}(id=${b.accountId},type=${b.type},curr=${b.currency})`).join(', ')}`,
      `Budgets: ${ctx.budgets.map((b) => `${b.name}(id=${b.id})`).join(', ') || 'None'}`,
      `Goals: ${ctx.goals.map((g) => `${g.name}(id=${g.id})`).join(', ') || 'None'}`,
      `Gigs: ${ctx.gigs.map((g) => `${g.clientName}(id=${g.id},status=${g.status})`).join(', ') || 'None'}`,
      `Recurring Obligations/Bills: ${(ctx.obligations ?? []).map((o) => `${o.name}(id=${o.id},${o.amount},${o.cadence},dueIn=${o.daysUntilDue}d)`).join(', ') || 'None'}`,
      `Recent Transactions: ${(ctx.recentTxs ?? []).map((t) => `${t.description}(id=${t.id})`).join(', ') || 'None'}`,
      `Active Screen Widgets: ${(ctx.activeWidgets ?? [])
        .map((w) =>
          w.configJson
            ? `${w.title}(id=${w.id},type=${w.widgetType},content=${JSON.stringify(w.configJson)})`
            : `${w.title}(id=${w.id},type=${w.widgetType})`,
        )
        .join(', ') || 'NONE (blank canvas)'}`,
      `Active Autopilot Rules: ${(ctx.automations ?? []).map((r) => `${r.name}(id=${r.id},trigger=${r.trigger})`).join(', ') || 'None'}`,
      'FULL-CONTROL TOOL SCHEMAS (use exact field names):',
      '- setAccountBalance: {"accountId":"<uuid>","targetAmount":"300000.00","memo":"string"} -> USE THIS whenever user says "set my bank/cash balance to X" (computes exact delta automatically!)',
      '- resetBalancesToZero: {"memo":"string"} -> USE THIS whenever user says "clear/reset/zero out my balances / start fresh"',
      '- postTransaction: {"description":"string","debitAccountId":"<uuid>","creditAccountId":"<uuid>","amount":"15000.00","lifeBucket":"NEEDS|WANTS|FIXED_OBLIGATION|LEAKAGE_IMPULSE|GOAL_FUND"} (ONLY for new inflows/expenses/transfers, NEVER to set an exact balance)',
      '- reverseTransaction: {"transactionId":"<uuid>","reason":"string"} -> voids/reverses a posted transaction',
      '- reconcileCash: {"cashAccountId":"<uuid>","leakageExpenseAccountId":"<uuid>","countedCashAmount":"12000.00","memo":"string"}',
      '- createAccount: {"name":"string","type":"BANK|CASH_WALLET|INVESTMENT|GOAL_SINKING_FUND|CREDIT_CARD","currency":"NGN"} | archiveAccount: {"accountId":"<uuid>"}',
      '- createBudget: {"name":"string","lifeBucket":"NEEDS|WANTS|FIXED_OBLIGATION|LEAKAGE_IMPULSE","limitAmount":"150000.00","currency":"NGN"} | updateBudget: {"budgetId":"<uuid>","name":"...","limitAmount":"..."} | deleteBudget: {"budgetId":"<uuid>"}',
      '- createGoal: {"name":"string","accountId":"<GOAL_SINKING_FUND uuid>","targetAmount":"12000000.00","priority":"HIGH|MEDIUM|LOW"} | updateGoal: {"goalId":"<uuid>","name":"...","targetAmount":"..."} | deleteGoal: {"goalId":"<uuid>"} | contributeGoal: {"goalId":"<uuid>","sourceAccountId":"<uuid>","amount":"50000.00"}',
      '- createGig: {"clientName":"string","projectName":"string","expectedAmount":"300000.00","currency":"NGN"} | updateGig: {"gigId":"<uuid>","clientName":"...","expectedAmount":"..."} | deleteGig: {"gigId":"<uuid>"} | markGigPaid: {"gigId":"<uuid>","destinationAccountId":"<uuid>","incomeAccountId":"<uuid>"}',
      `- addWidget: {"widgetType":"${Object.values(WorkspaceWidgetType).join('|')}","title":"string","colSpan":1|2,"configJson":{"summary":"optional text","items":[{"label":"string","value":"string","tone":"default|accent|success|danger"}]}} (use CUSTOM_CARD for any custom plan/checklist/metric card!)`,
      '- updateWidget: {"widgetId":"<uuid>","title":"string","colSpan":1|2,"position":0,"configJson":{...}} -> rename, resize, reorder, or edit any widget',
      '- removeWidget: {"widgetId":"<uuid>"} OR {"widgetType":"..."} -> DELETE a specific widget from the UI immediately',
      '- resetWorkspace: {} -> remove ALL widgets from the UI',
      '- forgetMemory: {"memoryId":"<uuid>"} | clearAllMemories: {} -> delete a specific learned memory or wipe ALL memories',
      '- clearAllBudgets: {} | clearAllGoals: {} | clearAllGigs: {} | clearCustomAccounts: {} | clearAllBrainSignals: {} | clearOtherConversations: {} -> bulk-clear any domain completely',
      '- createAutomationRule: {"name":"string","triggerType":"ON_GIG_PAID|ON_INCOME|ON_EXPENSE|DAILY_BURN_ALERT","actionType":"ROUTE_PERCENT_TO_ACCOUNT|ALERT_THRESHOLD|LOCK_WANTS_BUDGET","configJson":{"percentage":30,"targetAccountId":"<uuid>","targetLabel":"Rent","threshold":"15000"}} | deleteAutomationRule: {"ruleId":"<uuid>"} | clearAllAutomationRules: {}',
      '- createRecurringObligation: {"name":"Apartment Rent","amount":"150000.00","currency":"NGN","cadence":"WEEKLY|MONTHLY|QUARTERLY|ANNUAL","nextDueDate":"2027-01-01T00:00:00.000Z","lifeBucket":"FIXED_OBLIGATION"} | markObligationPaid: {"obligationId":"<uuid>"} | deleteRecurringObligation: {"obligationId":"<uuid>"}',
      '- recordFxRate: {"fromCurrency":"USD","toCurrency":"NGN","rate":"1620.00"} -> records a new multi-currency FX snapshot in PostgreSQL for live Net Worth & gig conversion',
      '- activateSurvivalMode: {} -> DOOMSDAY EMERGENCY MODE: pauses all Wants/Leakage budgets, computes exact liquid cash runway in days, and displays a red-alert Survival Runway card!',
      '- undoLastAction: {} -> 1-COMMAND UNDO: reverses the last executed transactions, widgets, goals, budgets, gigs, or rules!',
      '- clearEverything: {} -> NUCLEAR MASTER RESET: voids/zeros ALL transactions & balances (Net Worth/Inflow/Spend/Leakage -> 0), deletes ALL goals, budgets, gigs, memories, automations, brain signals, custom accounts, and resets the Adaptive Screen to a completely blank canvas!',
      'EXECUTION RULES:',
      '1. Pure greeting ("Hi", "Hello"): greet warmly, actions: [].',
      '2. Deletions, clears, resets, edits, or balance changes ("clear everything", "wipe everything", "delete X", "clear all memories/gigs/goals/budgets/signals/chats"): EXECUTE IMMEDIATELY! If the user asks to clear/wipe EVERYTHING or start completely from scratch, call `clearEverything` (and `clearOtherConversations` if they also want old chats cleared). Never hesitate or refuse a user clear command.',
      '   - If X is an ACCOUNT name visible in Accounts (e.g. "Car Goal Fund", "Rent Sinking Fund", "Investment Portfolio"), call `archiveAccount` with its exact `accountId`! Do NOT call `removeWidget` for an account row!',
      '   - If X is text, a label, or a figure displayed inside a `CUSTOM_CARD` widget (check `content=` in Active Screen Widgets above!), you MUST call `updateWidget` with that widget\'s exact `widgetId` AND the full updated `configJson` (preserving unaffected items) so the card text updates live on screen!',
      '   - If X is a WIDGET title/type in Active Screen Widgets, call `removeWidget` with its exact `widgetId` (only if it is actually in Active Screen Widgets!).',
      '   - If X is a GOAL, BUDGET, GIG, or TRANSACTION, call `deleteGoal` / `deleteBudget` / `deleteGig` / `reverseTransaction` with its exact ID.',
      '   - Never claim something was deleted if you did not call the exact matching tool for that item.',
      '3. Concrete numbers/goals/budgets/gigs/expenses: EXECUTE the matching record tool(s) AND addWidget (if not already active) immediately so the Adaptive Screen updates in real time.',
      'Return strictly valid JSON: {"answer":"conversational spoken-friendly reply","actions":[{"tool":"...","summary":"...","args":{...}}],"memoriesToSave":[{"category":"GOAL|OBLIGATION|INCOME_PATTERN|BUDGET_RULE|LEAKAGE_HABIT|PREFERENCE|FACT","fact":"concise durable fact"}]}',
    ].join('\n');

    if (geminiKey) {
      const primaryModel = this.config
        .get<string>('GEMINI_MODEL', 'gemini-3.5-flash-lite')
        .trim();
      const modelsToTry = Array.from(
        new Set([primaryModel, 'gemini-3.1-flash-lite', 'gemini-3.5-flash']),
      );
      let lastError = 'Gemini operator failed';

      for (const geminiModel of modelsToTry) {
        try {
          const res = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${geminiModel}:generateContent?key=${geminiKey}`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              signal: AbortSignal.timeout(15_000),
              body: JSON.stringify({
                contents: [{ parts: [{ text: `${systemPrompt}\n\nUser: ${prompt}` }] }],
                generationConfig: { responseMimeType: 'application/json', temperature: 0.4 },
              }),
            },
          );
          if (!res.ok) {
            lastError = `Gemini operator (${geminiModel}) error ${res.status}`;
            this.logger.warn(lastError);
            continue;
          }
          const json = (await res.json()) as {
            candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
          };
          const rawText = (json.candidates?.[0]?.content?.parts?.[0]?.text ?? '')
            .replace(/^```(?:json)?\s*/i, '')
            .replace(/\s*```$/i, '')
            .trim();
          const parsed = JSON.parse(
            rawText || '{"answer":"","actions":[],"memoriesToSave":[]}',
          ) as {
            answer?: string;
            actions?: PlannedOperatorActionDto[];
            memoriesToSave?: Array<{ category: MemoryCategory; fact: string }>;
          };
          return {
            provider: geminiModel,
            answer: parsed.answer || 'I am here. What would you like to work on with your finances?',
            actions: Array.isArray(parsed.actions) ? parsed.actions : [],
            memoriesToSave: Array.isArray(parsed.memoriesToSave) ? parsed.memoriesToSave : [],
          };
        } catch (err) {
          lastError = `Gemini operator (${geminiModel}) failed: ${
            err instanceof Error ? err.message : String(err)
          }`;
          this.logger.warn(lastError);
        }
      }

      if (!openaiKey) {
        throw new Error(lastError);
      }
    }

    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${openaiKey}` },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        temperature: 0.1,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: prompt },
        ],
      }),
    });
    if (!res.ok) throw new Error(`OpenAI operator error ${res.status}`);
    const json = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
    const parsed = JSON.parse(
      json.choices?.[0]?.message?.content ?? '{"answer":"","actions":[],"memoriesToSave":[]}',
    ) as {
      answer?: string;
      actions?: PlannedOperatorActionDto[];
      memoriesToSave?: Array<{ category: MemoryCategory; fact: string }>;
    };
    return {
      provider: 'openai',
      answer: parsed.answer || 'Action plan prepared.',
      actions: Array.isArray(parsed.actions) ? parsed.actions : [],
      memoriesToSave: Array.isArray(parsed.memoriesToSave) ? parsed.memoriesToSave : [],
    };
  }

  private planDeterministically(
    prompt: string,
    ctx: {
      baseCurrency: string;
      balances: Array<{
        accountId: string;
        name: string;
        type: AccountType;
        currency: string;
        lifeBucket: LifeBucket | null;
      }>;
      citations: string[];
      memories: string[];
      recentChat: string[];
      hasExistingScreen: boolean;
      userTurnCount: number;
    },
  ) {
    const clauses = prompt
      .split(/(?:,|\band\b|;|\n)+/i)
      .map((c) => c.trim())
      .filter((c) => c.length >= 4);

    const actions: PlannedOperatorActionDto[] = [];
    const memoriesToSave: Array<{ category: MemoryCategory; fact: string }> = [];

    const bankAcc = ctx.balances.find((a) => a.type === AccountType.BANK);
    const cashAcc = ctx.balances.find((a) => a.type === AccountType.CASH_WALLET);
    const leakAcc = ctx.balances.find((a) => a.lifeBucket === LifeBucket.LEAKAGE_IMPULSE);
    const needsAcc = ctx.balances.find((a) => a.lifeBucket === LifeBucket.NEEDS);
    const gigIncomeAcc =
      ctx.balances.find(
        (a) => a.type === AccountType.INCOME_SOURCE && a.name.toLowerCase().includes('gig'),
      ) ?? ctx.balances.find((a) => a.type === AccountType.INCOME_SOURCE);
    const carAcc =
      ctx.balances.find(
        (a) => a.type === AccountType.GOAL_SINKING_FUND && a.name.toLowerCase().includes('car'),
      ) ?? ctx.balances.find((a) => a.type === AccountType.GOAL_SINKING_FUND);
    const rentAcc =
      ctx.balances.find(
        (a) => a.type === AccountType.GOAL_SINKING_FUND && a.name.toLowerCase().includes('rent'),
      ) ?? carAcc;

    for (const clause of clauses) {
      const lower = clause.toLowerCase();
      const amtMatch = clause.match(/(\d+(?:,\d{3})*(?:\.\d{1,2})?)\s*(k|m)?/i);
      const parsedAmount = amtMatch
        ? (
            Number(amtMatch[1].replace(/,/g, '')) *
            (amtMatch[2]?.toLowerCase() === 'k'
              ? 1000
              : amtMatch[2]?.toLowerCase() === 'm'
                ? 1_000_000
                : 1)
          ).toFixed(2)
        : null;

      if (lower.includes('budget') && parsedAmount) {
        const bucket =
          lower.includes('rent') || lower.includes('fixed')
            ? LifeBucket.FIXED_OBLIGATION
            : lower.includes('want') || lower.includes('lifestyle')
              ? LifeBucket.WANTS
              : lower.includes('leak') || lower.includes('impulse')
                ? LifeBucket.LEAKAGE_IMPULSE
                : LifeBucket.NEEDS;

        actions.push({
          tool: 'createBudget',
          summary: `Create monthly ${bucket} budget for ${ctx.baseCurrency} ${parsedAmount}`,
          args: {
            name: `${bucket.replace('_', ' ')} Monthly Cap`,
            lifeBucket: bucket,
            limitAmount: parsedAmount,
            currency: ctx.baseCurrency,
            rolloverEnabled: bucket === LifeBucket.FIXED_OBLIGATION,
          },
        });
        memoriesToSave.push({
          category: MemoryCategory.BUDGET_RULE,
          fact: `User tracks a monthly ${bucket} budget cap of ${ctx.baseCurrency} ${parsedAmount}.`,
        });
      } else if ((lower.includes('reconcile') || lower.includes('cash left')) && parsedAmount && cashAcc && leakAcc) {
        actions.push({
          tool: 'reconcileCash',
          summary: `Reconcile Cash Wallet against counted ${ctx.baseCurrency} ${parsedAmount}`,
          args: {
            cashAccountId: cashAcc.accountId,
            leakageExpenseAccountId: leakAcc.accountId,
            countedCashAmount: parsedAmount,
          },
        });
      } else if ((lower.includes('goal') || lower.includes('buy a car') || lower.includes('buy car')) && parsedAmount && carAcc) {
        const isRent = lower.includes('rent');
        const targetAcc = isRent && rentAcc ? rentAcc : carAcc;
        const goalName = isRent ? 'Annual Rent Reserve' : lower.includes('car') ? 'Car Purchase Goal' : 'Personal Target Goal';
        actions.push({
          tool: 'createGoal',
          summary: `Create "${goalName}" target for ${ctx.baseCurrency} ${parsedAmount}`,
          args: {
            name: goalName,
            accountId: targetAcc.accountId,
            targetAmount: parsedAmount,
            priority: isRent ? GoalPriority.CRITICAL : GoalPriority.HIGH,
          },
        });
        memoriesToSave.push({
          category: isRent ? MemoryCategory.OBLIGATION : MemoryCategory.GOAL,
          fact: `User is saving toward "${goalName}" with a target of ${ctx.baseCurrency} ${parsedAmount}.`,
        });
      } else if (/(withdrew|withdraw|atm)/i.test(lower) && parsedAmount && bankAcc && cashAcc) {
        actions.push({
          tool: 'postTransaction',
          summary: `Transfer ${ctx.baseCurrency} ${parsedAmount} from ${bankAcc.name} to ${cashAcc.name}`,
          args: {
            description: 'ATM Cash Withdrawal',
            debitAccountId: cashAcc.accountId,
            creditAccountId: bankAcc.accountId,
            amount: parsedAmount,
            lifeBucket: LifeBucket.TRANSFER,
          },
        });
      } else if (/(gig|client|freelance|paid me)/i.test(lower) && parsedAmount && bankAcc && gigIncomeAcc) {
        actions.push({
          tool: 'postTransaction',
          summary: `Post gig inflow of ${ctx.baseCurrency} ${parsedAmount} to ${bankAcc.name}`,
          args: {
            description: clause.slice(0, 120),
            debitAccountId: bankAcc.accountId,
            creditAccountId: gigIncomeAcc.accountId,
            amount: parsedAmount,
            lifeBucket: LifeBucket.INCOME,
          },
        });
        memoriesToSave.push({
          category: MemoryCategory.INCOME_PATTERN,
          fact: `User receives freelance/gig income (${clause.slice(0, 90)}).`,
        });
      } else if (/(spent|paid|bought)/i.test(lower) && parsedAmount && bankAcc && needsAcc) {
        const isLeak = /(delivery|shawarma|uber|bolt|impulse|snack|drinks)/i.test(lower);
        actions.push({
          tool: 'postTransaction',
          summary: `Log ${isLeak ? 'leakage' : 'expense'} of ${ctx.baseCurrency} ${parsedAmount}: ${clause.slice(0, 60)}`,
          args: {
            description: clause.slice(0, 120),
            debitAccountId: isLeak && leakAcc ? leakAcc.accountId : needsAcc.accountId,
            creditAccountId: lower.includes('cash') && cashAcc ? cashAcc.accountId : bankAcc.accountId,
            amount: parsedAmount,
            lifeBucket: isLeak ? LifeBucket.LEAKAGE_IMPULSE : LifeBucket.NEEDS,
          },
        });
        if (isLeak) {
          memoriesToSave.push({
            category: MemoryCategory.LEAKAGE_HABIT,
            fact: `Recurring discretionary/leakage pattern noted: ${clause.slice(0, 90)}.`,
          });
        }
      } else if (lower.includes('account') && (lower.includes('create') || lower.includes('add'))) {
        const currency = lower.includes('usd') ? 'USD' : lower.includes('eur') ? 'EUR' : lower.includes('gbp') ? 'GBP' : ctx.baseCurrency;
        actions.push({
          tool: 'createAccount',
          summary: `Create ${currency} Bank Account`,
          args: {
            name: `${currency} Domiciliary Account`,
            type: AccountType.BANK,
            currency,
          },
        });
      }
    }

    const fullLower = prompt.toLowerCase();
    const explicitBuildIntent = /(build|create|show|add|set up|go ahead|yes|ready|proceed|log|withdrew|spent|paid)/i.test(
      fullLower,
    );

    const isSimpleGreeting =
      /^(hi|hello|hey|good morning|good afternoon|good evening|yo|sup|howdy)[\s!.,?]*$/i.test(
        prompt.trim(),
      );
    if (isSimpleGreeting && actions.length === 0) {
      return {
        provider: 'deterministic-operator',
        answer:
          'Hey! I am ExpenseCal, your personal finance companion. What would you like to tackle today — logging income or expenses, finding where money is leaking, or planning a goal?',
        actions: [],
        memoriesToSave: [],
      };
    }

    // CONVERSATION-FIRST GATE: On a blank canvas turn 1 without explicit create/log/build command,
    // converse first and learn about the user before rendering their personalized UI.
    if (!ctx.hasExistingScreen && ctx.userTurnCount <= 1 && actions.length === 0 && !explicitBuildIntent) {
      if (prompt.trim().length >= 12) {
        memoriesToSave.push({
          category: MemoryCategory.GOAL,
          fact: `Initial user goal shared: ${prompt.slice(0, 180)}`,
        });
      }
      const mentionsLeakage = /(leak|zero savings|no savings|where.*money|can't track)/i.test(
        fullLower,
      );
      return {
        provider: 'deterministic-operator',
        answer: mentionsLeakage
          ? 'Got it — not knowing where your money goes is frustrating, and we can fix that together. How does money mostly come in for you (salary, gigs, or both), and what is the first goal you want to protect?'
          : 'Got it. Tell me a bit more about how your income comes in and what you want to track or save for first, and I will build your personal screen around that.',
        actions: [],
        memoriesToSave,
      };
    }

    const combinedContext = `${ctx.memories.join(' ')} ${ctx.recentChat.join(' ')} ${prompt}`.toLowerCase();
    const addedWidgets = new Set<WorkspaceWidgetType>();
    const queueWidget = (widgetType: WorkspaceWidgetType, title?: string, colSpan = 1) => {
      if (addedWidgets.has(widgetType)) return;
      addedWidgets.add(widgetType);
      actions.push({
        tool: 'addWidget',
        summary: `Add "${title ?? widgetType}" to your personal workspace`,
        args: { widgetType, title, colSpan },
      });
    };

    if (/(clear|wipe|reset|delete).*(everything|all data|from scratch|factory)/i.test(fullLower)) {
      actions.push({
        tool: 'clearEverything',
        summary: 'Wipe all balances, transactions, goals, budgets, gigs, memories, signals, and screen widgets',
        args: {},
      });
    } else if (/(clear|reset).*(screen|workspace|canvas)/i.test(fullLower)) {
      actions.push({
        tool: 'resetWorkspace',
        summary: 'Reset personal screen back to blank canvas',
        args: {},
      });
    } else {
      if (/(leak|can't track|dont know where|don't know where|where my money|no savings|zero savings)/i.test(combinedContext)) {
        queueWidget(WorkspaceWidgetType.LEAKAGE_WATCH, 'Leakage Intelligence Watch', 2);
        queueWidget(WorkspaceWidgetType.GOAL_TRACKER, 'Savings & Goal Plan', 1);
        queueWidget(WorkspaceWidgetType.CASH_WALLET, 'Cash Wallet Check', 1);
        memoriesToSave.push({
          category: MemoryCategory.GOAL,
          fact: 'Primary focus: stop financial leakages, track untracked money, and build savings from zero.',
        });
      }
      if (/(gig|freelance|client|usd|dollar)/i.test(combinedContext)) {
        queueWidget(WorkspaceWidgetType.GIG_PIPELINE, 'Gig & Inflow Pipeline', 1);
        queueWidget(WorkspaceWidgetType.NET_WORTH_HERO, 'Net Worth & Cashflow', 2);
      }
      if (/(budget|food|rent|bill|spending cap|salary)/i.test(combinedContext)) {
        queueWidget(WorkspaceWidgetType.BUDGET_PACE, 'Monthly Budget Pace', 1);
      }
      if (/(car|saving|goal|target|invest)/i.test(combinedContext)) {
        queueWidget(WorkspaceWidgetType.GOAL_TRACKER, 'Savings & Big Goals', 1);
      }
      if (/(cash|withdraw|atm)/i.test(combinedContext)) {
        queueWidget(WorkspaceWidgetType.CASH_WALLET, 'Cash Wallet Check', 1);
      }
      if (/(brain|signal|alert)/i.test(combinedContext)) {
        queueWidget(WorkspaceWidgetType.BRAIN_SIGNALS, 'Finance Brain Signals', 1);
      }
      if (/(memory|remember)/i.test(combinedContext)) {
        queueWidget(WorkspaceWidgetType.MEMORY_BANK, 'Learned Financial Memory', 1);
      }
      if (/(ledger|journal|transaction|account|net worth)/i.test(combinedContext)) {
        queueWidget(WorkspaceWidgetType.NET_WORTH_HERO, 'Net Worth & Liquid Cash', 2);
        queueWidget(WorkspaceWidgetType.RECENT_JOURNAL, 'Recent Ledger Journal', 1);
      }
    }

    const answer =
      actions.length > 0
        ? `Based on our conversation, I've built and updated your personalized workspace with ${actions.length} tailored action(s). Tell me anytime if you want to log an inflow, spot a leak, or reshape your screen.`
        : `I'm listening. Your live snapshot is ${ctx.citations.join(', ')}. Tell me about your income, spending, or savings goals and I'll adapt your workspace around you.`;

    return { provider: 'deterministic-operator', answer, actions, memoriesToSave };
  }
}
