import { BadRequestException } from '@nestjs/common';
import {
  AccountType,
  EntryDirection,
  NormalBalance,
  TransactionStatus,
} from '@expense-cal/shared';
import { LedgerService } from './ledger.service';

describe('LedgerService (double-entry & multi-currency invariants)', () => {
  const userId = 'user-1';
  const usdBank = {
    id: 'acc-usd-bank',
    userId,
    name: 'USD Bank',
    type: AccountType.BANK,
    normalBalance: NormalBalance.DEBIT,
    currency: 'USD',
    lifeBucket: null,
    isArchived: false,
  };
  const usdGigIncome = {
    id: 'acc-usd-gigs',
    userId,
    name: 'Income: Gigs (USD)',
    type: AccountType.INCOME_SOURCE,
    normalBalance: NormalBalance.CREDIT,
    currency: 'USD',
    lifeBucket: null,
    isArchived: false,
  };

  function createService(overrides?: {
    existingTx?: unknown;
    balances?: unknown[];
  }) {
    const savedTx = { id: 'tx-1', entries: [] as unknown[] };
    const txRepo = {
      findOne: jest.fn().mockResolvedValue(overrides?.existingTx ?? null),
      find: jest.fn().mockResolvedValue([]),
      create: jest.fn((v) => ({ id: 'tx-1', ...v })),
      save: jest.fn(async (v) => ({ ...savedTx, ...v })),
    };
    const entryRepo = {
      create: jest.fn((v) => v),
      save: jest.fn(async (v) => v),
    };
    const accountRepo = {
      find: jest.fn().mockResolvedValue([usdBank, usdGigIncome]),
    };
    const userRepo = {
      findOne: jest.fn().mockResolvedValue({ id: userId, baseCurrency: 'NGN' }),
    };
    const fxService = {
      resolveRateScaled: jest.fn().mockResolvedValue(1_600_000_000n), // 1600.000000 NGN/USD
    };
    const accountsService = {
      getBalances: jest.fn().mockResolvedValue(overrides?.balances ?? []),
    };
    const dataSource = {
      transaction: jest.fn(async (cb: (manager: unknown) => Promise<unknown>) =>
        cb({
          getRepository: (entity: { name: string }) =>
            entity.name === 'LedgerTransactionEntity' ? txRepo : entryRepo,
        }),
      ),
    };

    const service = new LedgerService(
      txRepo as never,
      accountRepo as never,
      userRepo as never,
      fxService as never,
      accountsService as never,
      dataSource as never,
    );

    return { service, txRepo, entryRepo, dataSource };
  }

  it('posts a balanced multi-currency USD gig converted to NGN base currency', async () => {
    const { service, entryRepo, dataSource } = createService();

    const result = await service.postTransaction(userId, {
      description: 'API Architecture Gig',
      entries: [
        { accountId: usdBank.id, direction: EntryDirection.DEBIT, amount: '1000.00' },
        { accountId: usdGigIncome.id, direction: EntryDirection.CREDIT, amount: '1000.00' },
      ],
    });

    expect(dataSource.transaction).toHaveBeenCalledTimes(1);
    expect(entryRepo.save).toHaveBeenCalledTimes(1);
    expect(result.entries).toHaveLength(2);
    expect(result.entries[0].amountMinor).toBe('100000');
    expect(result.entries[0].baseAmountMinor).toBe('160000000'); // ₦1,600,000.00 in kobo
    expect(result.entries[1].baseAmountMinor).toBe('160000000');
  });

  it('rejects an unbalanced transaction before opening a DB transaction', async () => {
    const { service, dataSource } = createService();

    await expect(
      service.postTransaction(userId, {
        description: 'Corrupted Entry',
        entries: [
          { accountId: usdBank.id, direction: EntryDirection.DEBIT, amount: '1000.00' },
          { accountId: usdGigIncome.id, direction: EntryDirection.CREDIT, amount: '999.00' },
        ],
      }),
    ).rejects.toThrow(BadRequestException);

    expect(dataSource.transaction).not.toHaveBeenCalled();
  });

  it('returns existing transaction when idempotencyKey already exists', async () => {
    const existing = { id: 'tx-existing', status: TransactionStatus.POSTED, entries: [] };
    const { service, dataSource } = createService({ existingTx: existing });

    const res = await service.postTransaction(userId, {
      description: 'Duplicate Alert',
      idempotencyKey: 'bank-alert-1234',
      entries: [
        { accountId: usdBank.id, direction: EntryDirection.DEBIT, amount: '100.00' },
        { accountId: usdGigIncome.id, direction: EntryDirection.CREDIT, amount: '100.00' },
      ],
    });

    expect(res.id).toBe('tx-existing');
    expect(dataSource.transaction).not.toHaveBeenCalled();
  });

  it('calculates net worth as total assets minus liabilities', async () => {
    const { service } = createService({
      balances: [
        { type: AccountType.BANK, baseBalanceMinor: '50000000' }, // ₦500,000
        { type: AccountType.CASH_WALLET, baseBalanceMinor: '5000000' }, // ₦50,000
        { type: AccountType.INVESTMENT, baseBalanceMinor: '120000000' }, // ₦1,200,000
        { type: AccountType.GOAL_SINKING_FUND, baseBalanceMinor: '80000000' }, // ₦800,000
        { type: AccountType.CREDIT_CARD, baseBalanceMinor: '15000000' }, // ₦150,000 debt
      ],
    });

    const summary = await service.getNetWorthSummary(userId);
    expect(summary.totalAssetsMinor).toBe('255000000');
    expect(summary.totalLiabilitiesMinor).toBe('15000000');
    expect(summary.netWorthMinor).toBe('240000000');
    expect(summary.breakdown.cashWalletMinor).toBe('5000000');
  });
});
