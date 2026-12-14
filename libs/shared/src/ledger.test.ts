import { describe, expect, it } from 'vitest';
import { EntryDirection } from './enums';
import { validateBalancedEntries } from './ledger';

describe('validateBalancedEntries (double-entry invariants)', () => {
  it('accepts a balanced single-currency transaction (ATM withdrawal)', () => {
    const result = validateBalancedEntries([
      {
        accountId: 'cash-wallet',
        direction: EntryDirection.DEBIT,
        amountMinor: 5000000n,
        currency: 'NGN',
        baseAmountMinor: 5000000n,
      },
      {
        accountId: 'gtb-bank',
        direction: EntryDirection.CREDIT,
        amountMinor: 5000000n,
        currency: 'NGN',
        baseAmountMinor: 5000000n,
      },
    ]);

    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
    expect(result.totalBaseDebit).toBe(5000000n);
    expect(result.totalBaseCredit).toBe(5000000n);
  });

  it('accepts a balanced multi-leg split transaction (gig auto-split)', () => {
    const result = validateBalancedEntries([
      {
        accountId: 'rent-fund',
        direction: EntryDirection.DEBIT,
        amountMinor: 37500n,
        currency: 'USD',
        baseAmountMinor: 60000000n,
      },
      {
        accountId: 'car-fund',
        direction: EntryDirection.DEBIT,
        amountMinor: 30000n,
        currency: 'USD',
        baseAmountMinor: 48000000n,
      },
      {
        accountId: 'checking-usd',
        direction: EntryDirection.DEBIT,
        amountMinor: 82500n,
        currency: 'USD',
        baseAmountMinor: 132000000n,
      },
      {
        accountId: 'income-gigs',
        direction: EntryDirection.CREDIT,
        amountMinor: 150000n,
        currency: 'USD',
        baseAmountMinor: 240000000n,
      },
    ]);

    expect(result.valid).toBe(true);
    expect(result.totalBaseDebit).toBe(240000000n);
  });

  it('rejects an unbalanced transaction', () => {
    const result = validateBalancedEntries([
      {
        accountId: 'expense-food',
        direction: EntryDirection.DEBIT,
        amountMinor: 500000n,
        currency: 'NGN',
        baseAmountMinor: 500000n,
      },
      {
        accountId: 'cash-wallet',
        direction: EntryDirection.CREDIT,
        amountMinor: 499999n,
        currency: 'NGN',
        baseAmountMinor: 499999n,
      },
    ]);

    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes('imbalance'))).toBe(true);
  });

  it('rejects zero or negative entry amounts and single-line transactions', () => {
    const result = validateBalancedEntries([
      {
        accountId: 'cash-wallet',
        direction: EntryDirection.DEBIT,
        amountMinor: 0n,
        currency: 'NGN',
        baseAmountMinor: 0n,
      },
    ]);

    expect(result.valid).toBe(false);
    expect(result.errors.length).toBeGreaterThanOrEqual(2);
  });
});
