import { AccountType, formatMinorUnits, GigStatus } from '@expense-cal/shared';
import { CheckCircle2 } from 'lucide-react';
import type { GigRecord } from '@/api/gigs.api';
import type { AccountBalance } from '@/api/ledger.api';
import { useMarkGigPaidMutation } from '@/queries/gigs.queries';

interface GigListProps {
  gigs: GigRecord[];
  accounts: AccountBalance[];
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
}

export function GigList({ gigs, accounts, isLoading, isError, onRetry }: GigListProps) {
  const markPaidMutation = useMarkGigPaidMutation();
  const bankAcc = accounts.find((a) => a.type === AccountType.BANK);
  const gigIncomeAcc = accounts.find(
    (a) => a.type === AccountType.INCOME_SOURCE && a.name.toLowerCase().includes('gig'),
  ) ?? accounts.find((a) => a.type === AccountType.INCOME_SOURCE);

  if (isLoading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map((s) => (
          <div key={s} className="h-24 bg-muted border border-border rounded-sm animate-pulse" />
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-sm flex items-center justify-between">
        <p className="text-xs text-destructive">Failed to load gig pipeline.</p>
        <button
          type="button"
          onClick={onRetry}
          className="text-xs font-medium px-2.5 py-1 bg-card border border-border rounded-sm"
        >
          Retry
        </button>
      </div>
    );
  }

  if (gigs.length === 0) {
    return (
      <div className="p-6 bg-card border border-border rounded-sm text-sm text-muted-foreground">
        No gigs recorded yet. Add a client project to track inflows and auto-split payouts.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {markPaidMutation.error && (
        <div className="p-3 text-xs text-destructive bg-destructive/10 border border-destructive/20 rounded-sm">
          {markPaidMutation.error.message}
        </div>
      )}

      {gigs.map((gig) => (
        <article
          key={gig.id}
          className="bg-card border border-border rounded-sm p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-semibold text-foreground">{gig.clientName}</h3>
              <span
                className={`text-xs px-2 py-0.5 rounded-sm font-medium ${
                  gig.status === GigStatus.PAID
                    ? 'bg-success/10 text-success'
                    : 'bg-warning/10 text-warning'
                }`}
              >
                {gig.status}
              </span>
            </div>
            <p className="text-xs text-muted-foreground">{gig.projectName}</p>
            {gig.splitRules.length > 0 && (
              <p className="text-xs text-muted-foreground">
                Splits: {gig.splitRules.map((r) => `${r.percentage}% ${r.label}`).join(' · ')}
              </p>
            )}
          </div>

          <div className="flex items-center gap-3">
            <span className="text-base font-semibold font-mono tabular-nums text-foreground">
              {formatMinorUnits(gig.expectedAmountMinor, gig.currency)}
            </span>

            {gig.status !== GigStatus.PAID && bankAcc && gigIncomeAcc && (
              <button
                type="button"
                disabled={markPaidMutation.isPending}
                onClick={() =>
                  markPaidMutation.mutate({
                    id: gig.id,
                    payload: {
                      destinationAccountId: bankAcc.accountId,
                      incomeAccountId: gigIncomeAcc.accountId,
                    },
                  })
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-accent text-accent-foreground rounded-sm disabled:opacity-50"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                Mark Paid &amp; Split
              </button>
            )}
          </div>
        </article>
      ))}
    </div>
  );
}
