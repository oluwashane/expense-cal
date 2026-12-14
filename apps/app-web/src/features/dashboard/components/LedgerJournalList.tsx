import { formatMinorUnits } from '@expense-cal/shared';
import type { LedgerTransactionRecord } from '@/api/ledger.api';

interface LedgerJournalListProps {
  transactions: LedgerTransactionRecord[];
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
}

export function LedgerJournalList({
  transactions,
  isLoading,
  isError,
  onRetry,
}: LedgerJournalListProps) {
  return (
    <section className="bg-card border border-border rounded-sm p-5">
      <h2 className="text-sm font-semibold text-foreground mb-4">Recent Ledger Journal</h2>

      {isLoading ? (
        <div className="space-y-2">
          {[1, 2, 3].map((row) => (
            <div key={row} className="h-14 bg-muted rounded-sm animate-pulse" />
          ))}
        </div>
      ) : isError ? (
        <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-sm flex items-center justify-between">
          <p className="text-xs text-destructive">Failed to load ledger journal.</p>
          <button
            type="button"
            onClick={onRetry}
            className="text-xs font-medium px-2.5 py-1 bg-card border border-border rounded-sm"
          >
            Retry
          </button>
        </div>
      ) : transactions.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No ledger entries yet. Post your first gig payout, ATM withdrawal, or expense above.
        </p>
      ) : (
        <div className="divide-y divide-border">
          {transactions.map((tx) => (
            <div
              key={tx.id}
              className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
            >
              <div>
                <p className="text-sm font-medium text-foreground">{tx.description}</p>
                <p className="text-xs text-muted-foreground">
                  {new Date(tx.occurredAt).toLocaleString()} · {tx.provenance} · {tx.status}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {tx.entries.map((entry) => (
                  <span
                    key={entry.id}
                    className="text-xs px-2 py-1 bg-secondary border border-border rounded-sm font-mono tabular-nums text-foreground"
                  >
                    {entry.direction === 'DEBIT' ? 'DR' : 'CR'}{' '}
                    {entry.account?.name ?? 'Account'}:{' '}
                    {formatMinorUnits(entry.amountMinor, entry.currency)}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
