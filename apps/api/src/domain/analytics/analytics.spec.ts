import { AccountType, LifeBucket } from '@expense-cal/shared';
import { OperatorExecutionMode } from './dto/analytics.dto';
import { OperatorService } from './operator.service';

describe('OperatorService (Stateful Memory, Multi-Action & Zero-Hallucination)', () => {
  const userId = 'user-1';

  function createOperator() {
    const conversationRepo = {
      find: jest.fn().mockResolvedValue([]),
      findOne: jest.fn().mockResolvedValue(null),
      create: jest.fn((v) => ({ id: 'conv-1', ...v })),
      save: jest.fn(async (v) => ({ id: 'conv-1', ...v })),
      remove: jest.fn().mockResolvedValue(undefined),
    };

    const messageRepo = {
      find: jest.fn().mockResolvedValue([]),
      create: jest.fn((v) => ({ id: 'msg-1', ...v })),
      save: jest.fn(async (v) => ({ id: 'msg-1', ...v })),
    };

    const memoryRepo = {
      find: jest.fn().mockResolvedValue([]),
      findOne: jest.fn().mockResolvedValue(null),
      create: jest.fn((v) => ({ id: 'mem-1', ...v })),
      save: jest.fn(async (v) => ({ id: 'mem-1', ...v })),
    };

    const accountsService = {
      getBalances: jest.fn().mockResolvedValue([
        {
          accountId: 'acc-bank',
          name: 'Main Bank Account',
          type: AccountType.BANK,
          currency: 'NGN',
          lifeBucket: null,
        },
        {
          accountId: 'acc-cash',
          name: 'Cash Wallet',
          type: AccountType.CASH_WALLET,
          currency: 'NGN',
          lifeBucket: null,
        },
        {
          accountId: 'acc-leak',
          name: 'Expense: Untracked Cash Leakage',
          type: AccountType.EXPENSE_CATEGORY,
          currency: 'NGN',
          lifeBucket: LifeBucket.LEAKAGE_IMPULSE,
        },
        {
          accountId: 'acc-needs',
          name: 'Expense: Essential Needs',
          type: AccountType.EXPENSE_CATEGORY,
          currency: 'NGN',
          lifeBucket: LifeBucket.NEEDS,
        },
        {
          accountId: 'acc-car',
          name: 'Car Goal Fund',
          type: AccountType.GOAL_SINKING_FUND,
          currency: 'NGN',
          lifeBucket: LifeBucket.GOAL_FUND,
        },
      ]),
      create: jest.fn().mockResolvedValue({ id: 'new-acc-1' }),
    };

    const ledgerService = {
      getNetWorthSummary: jest.fn().mockResolvedValue({
        baseCurrency: 'NGN',
        netWorthMinor: '250000000',
        totalAssetsMinor: '250000000',
        totalLiabilitiesMinor: '0',
        breakdown: {
          bankMinor: '200000000',
          cashWalletMinor: '50000000',
          investmentsMinor: '0',
          goalFundsMinor: '0',
          creditDebtMinor: '0',
        },
      }),
      quickPostFlow: jest.fn().mockResolvedValue({ id: 'tx-100' }),
      reconcileCashWallet: jest.fn().mockResolvedValue({ transaction: { id: 'tx-rec-1' } }),
    };

    const budgetsService = {
      listWithActuals: jest.fn().mockResolvedValue([]),
      create: jest.fn().mockResolvedValue({ id: 'budget-1' }),
    };

    const gigsService = {
      list: jest.fn().mockResolvedValue([]),
      create: jest.fn().mockResolvedValue({ id: 'gig-1' }),
      markPaid: jest.fn(),
    };

    const goalsService = {
      listWithProgress: jest.fn().mockResolvedValue([]),
      create: jest.fn().mockResolvedValue({ id: 'goal-1' }),
      contribute: jest.fn(),
    };

    const analyticsService = {
      getLeakageSummary: jest.fn().mockResolvedValue({
        baseCurrency: 'NGN',
        periodDays: 30,
        totalInflowMinor: '500000000',
        totalExpenseMinor: '120000000',
        totalLeakageMinor: '40000000',
      }),
    };

    const workspaceLayoutService = {
      listWidgets: jest.fn().mockResolvedValue([]),
      addWidget: jest.fn().mockResolvedValue({ id: 'widget-1' }),
      removeWidgetByType: jest.fn().mockResolvedValue({ success: true }),
      resetWorkspace: jest.fn().mockResolvedValue({ success: true }),
    };

    const config = {
      get: jest.fn().mockReturnValue(''),
    };

    const operator = new OperatorService(
      conversationRepo as never,
      messageRepo as never,
      memoryRepo as never,
      accountsService as never,
      ledgerService as never,
      budgetsService as never,
      gigsService as never,
      goalsService as never,
      analyticsService as never,
      workspaceLayoutService as never,
      config as never,
    );

    return {
      operator,
      messageRepo,
      memoryRepo,
      budgetsService,
      goalsService,
      ledgerService,
      workspaceLayoutService,
    };
  }

  it('persists conversation, learns durable memory, and plans actions in CONFIRM mode', async () => {
    const { operator, messageRepo, memoryRepo, budgetsService } = createOperator();
    const res = await operator.handleCommand(userId, {
      prompt: 'Create a 150k monthly budget for Essential Needs',
      executionMode: OperatorExecutionMode.CONFIRM,
    });

    expect(res.plannedActions.some((a) => a.tool === 'createBudget')).toBe(true);
    expect(res.plannedActions.some((a) => a.tool === 'addWidget')).toBe(true);
    expect(res.receipts).toHaveLength(0);
    expect(budgetsService.create).not.toHaveBeenCalled();
    expect(messageRepo.save).toHaveBeenCalledTimes(2);
    expect(memoryRepo.save).toHaveBeenCalledTimes(1);
    expect(res.memoriesLearned).toHaveLength(1);
  });

  it('composes unique adaptive screens for different users and executes autonomously', async () => {
    const { operator, goalsService, ledgerService, workspaceLayoutService } = createOperator();

    // User A: freelancer saving for a car
    const resA = await operator.handleCommand(userId, {
      prompt: 'Create a Car goal for 12m, withdrew 50k cash',
      executionMode: OperatorExecutionMode.AUTONOMOUS,
    });

    expect(goalsService.create).toHaveBeenCalledTimes(1);
    expect(ledgerService.quickPostFlow).toHaveBeenCalledTimes(1);
    expect(workspaceLayoutService.addWidget).toHaveBeenCalled();
    expect(resA.receipts.every((r) => r.status === 'EXECUTED')).toBe(true);

    // User B: zero savings & leakage discovery — Turn 1 converses FIRST without dumping widgets
    const resB = await operator.handleCommand('user-b', {
      prompt: 'I have zero savings and I cannot track where my money is going',
      executionMode: OperatorExecutionMode.AUTONOMOUS,
    });
    expect(resB.plannedActions).toHaveLength(0);
    expect(resB.answer).toContain('How does money mostly come in');
    expect(resB.memoriesLearned).toHaveLength(1);

    // User C: simple greeting gets a natural greeting, not a leakage pitch
    const resC = await operator.handleCommand('user-c', {
      prompt: 'Hi.',
      executionMode: OperatorExecutionMode.AUTONOMOUS,
    });
    expect(resC.plannedActions).toHaveLength(0);
    expect(resC.answer).not.toContain('nothing saved');
    expect(resC.memoriesLearned).toHaveLength(0);
  });

  it('executes setAccountBalance, updateWidget, activateSurvivalMode, undoLastAction, and clearEverything cleanly', async () => {
    const { operator, messageRepo, memoryRepo, budgetsService, goalsService, ledgerService, workspaceLayoutService } =
      createOperator();

    // Extend mocks for new full-control & doomsday tools
    (ledgerService as Record<string, unknown>).setAccountBalance = jest
      .fn()
      .mockResolvedValue({ adjusted: true, transaction: { id: 'tx-adj-1' } });
    (ledgerService as Record<string, unknown>).resetAssetBalancesToZero = jest
      .fn()
      .mockResolvedValue(2);
    (ledgerService as Record<string, unknown>).reverseTransaction = jest
      .fn()
      .mockResolvedValue({ id: 'tx-rev-1' });
    (workspaceLayoutService as Record<string, unknown>).updateWidget = jest
      .fn()
      .mockResolvedValue({ id: 'widget-1' });
    (workspaceLayoutService as Record<string, unknown>).removeWidgetById = jest
      .fn()
      .mockResolvedValue({ success: true });
    (budgetsService as Record<string, unknown>).deactivate = jest
      .fn()
      .mockResolvedValue({ success: true });
    (budgetsService as Record<string, unknown>).clearAll = jest.fn().mockResolvedValue(1);
    (goalsService as Record<string, unknown>).clearAll = jest.fn().mockResolvedValue(1);
    (memoryRepo as Record<string, unknown>).update = jest.fn().mockResolvedValue({ affected: 2 });
    (messageRepo as Record<string, unknown>).findOne = jest.fn().mockResolvedValue({
      receiptsJson: [{ tool: 'postTransaction', status: 'EXECUTED', recordId: 'tx-100' }],
    });

    const receipts = await operator.executeActions(userId, [
      {
        tool: 'setAccountBalance',
        summary: 'Set Main Bank to 300k',
        args: { accountId: 'acc-bank', targetAmount: '300000.00' },
      },
      {
        tool: 'updateWidget',
        summary: 'Fix Mofi Monthly Pay label',
        args: {
          widgetId: 'widget-1',
          configJson: { summary: 'Monthly', items: [{ label: 'Mofi Monthly Pay', value: '175k' }] },
        },
      },
      {
        tool: 'activateSurvivalMode',
        summary: 'Activate emergency survival runway',
        args: {},
      },
      {
        tool: 'undoLastAction',
        summary: 'Undo last transaction',
        args: {},
      },
    ]);

    expect(receipts.every((r) => r.status === 'EXECUTED')).toBe(true);
    expect((ledgerService as Record<string, jest.Mock>).setAccountBalance).toHaveBeenCalledWith(
      userId,
      'acc-bank',
      '300000.00',
      undefined,
    );
    expect((workspaceLayoutService as Record<string, jest.Mock>).updateWidget).toHaveBeenCalledTimes(1);
    expect((ledgerService as Record<string, jest.Mock>).reverseTransaction).toHaveBeenCalledWith(
      userId,
      'tx-100',
      expect.objectContaining({ reason: expect.any(String) }),
    );
  });
});
