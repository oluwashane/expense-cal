import { BrainSignalSeverity, BrainSignalType } from '@expense-cal/shared';
import { BrainCriticService } from './brain-critic.service';

describe('BrainCriticService (Zero-Hallucination Signal Verification)', () => {
  const critic = new BrainCriticService();

  it('approves a signal with grounded ledger evidence and valid account IDs', () => {
    const verdict = critic.verifySignal(
      {
        signalType: BrainSignalType.POST_GIG_SPIKE,
        severity: BrainSignalSeverity.WARNING,
        title: 'Post-gig spending spike detected',
        explanation: 'Spending rose 32% in the 7 days after your payout.',
        evidence: ['Post-Gig 7d Spike: +32.0%'],
        suggestedActions: [
          {
            tool: 'createBudget',
            summary: 'Create impulse cap',
            args: { name: 'Impulse Cap', limitAmount: '40000.00', currency: 'NGN' },
          },
        ],
        dedupeKey: 'spike-32',
      },
      new Set(['acc-1']),
    );

    expect(verdict.approved).toBe(true);
    expect(verdict.verifiedActions).toHaveLength(1);
  });

  it('rejects a signal containing a hallucinated accountId or disallowed tool', () => {
    const verdict = critic.verifySignal(
      {
        signalType: BrainSignalType.CASH_RECONCILE_DUE,
        severity: BrainSignalSeverity.INFO,
        title: 'Cash check',
        explanation: 'Reconcile cash.',
        evidence: ['Cash Wallet: ₦50,000'],
        suggestedActions: [
          {
            tool: 'reconcileCash',
            summary: 'Reconcile cash',
            args: {
              cashAccountId: 'hallucinated-account-id',
              leakageExpenseAccountId: 'acc-2',
              countedCashAmount: '10000.00',
            },
          },
        ],
        dedupeKey: 'cash-1',
      },
      new Set(['acc-1', 'acc-2']),
    );

    expect(verdict.approved).toBe(false);
    expect(verdict.reasons.some((r) => r.includes('Hallucinated'))).toBe(true);
    expect(verdict.verifiedActions).toHaveLength(0);
  });
});
