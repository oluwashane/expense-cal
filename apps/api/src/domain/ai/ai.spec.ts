import { AccountType, LifeBucket } from '@expense-cal/shared';
import { scrubFinancialPii } from './pii-scrubber.util';
import { DeterministicFallbackProvider } from './providers/deterministic-fallback.provider';

describe('AI Privacy Guardrails & Deterministic Multi-Transaction Capture', () => {
  it('scrubs account numbers, card digits, and emails before external LLM calls', () => {
    const raw =
      'GTBank Alert: Acct: 0123456789 Debited NGN 25,000.00. Card 4532 1111 2222 3333. Contact user@example.com';
    const scrubbed = scrubFinancialPii(raw);

    expect(scrubbed).not.toContain('0123456789');
    expect(scrubbed).not.toContain('4532 1111 2222 3333');
    expect(scrubbed).not.toContain('user@example.com');
    expect(scrubbed).toContain('[REDACTED');
  });

  it('parses a multi-clause sentence into gig inflow, ATM cash transfer, and leakage spend', async () => {
    const provider = new DeterministicFallbackProvider();
    const accounts = [
      { id: 'bank-1', name: 'Main Bank Account', type: AccountType.BANK, currency: 'NGN', lifeBucket: null },
      { id: 'cash-1', name: 'Cash Wallet', type: AccountType.CASH_WALLET, currency: 'NGN', lifeBucket: null },
      { id: 'gig-1', name: 'Income: Gigs & Freelance', type: AccountType.INCOME_SOURCE, currency: 'NGN', lifeBucket: LifeBucket.INCOME },
      { id: 'needs-1', name: 'Expense: Essential Needs', type: AccountType.EXPENSE_CATEGORY, currency: 'NGN', lifeBucket: LifeBucket.NEEDS },
      { id: 'leak-1', name: 'Expense: Untracked Cash Leakage', type: AccountType.EXPENSE_CATEGORY, currency: 'NGN', lifeBucket: LifeBucket.LEAKAGE_IMPULSE },
    ];

    const res = await provider.extractFromText(
      'Client paid 500k for API gig, withdrew 50k cash, spent 18k on fuel and 12k on shawarma delivery',
      accounts,
      'NGN',
    );

    expect(res.flows).toHaveLength(4);
    expect(res.flows[0].debitAccountId).toBe('bank-1');
    expect(res.flows[0].creditAccountId).toBe('gig-1');
    expect(res.flows[0].amount).toBe('500000.00');

    expect(res.flows[1].debitAccountId).toBe('cash-1');
    expect(res.flows[1].creditAccountId).toBe('bank-1');
    expect(res.flows[1].amount).toBe('50000.00');

    expect(res.flows[2].debitAccountId).toBe('needs-1');
    expect(res.flows[3].debitAccountId).toBe('leak-1');
  });
});
