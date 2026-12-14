import { formatMinorUnits } from '@expense-cal/shared';
import { ArrowUpRight } from 'lucide-react';
import { useGigsQuery } from '@/queries/gigs.queries';
import {
  useAccountBalancesQuery,
  useLedgerTransactionsQuery,
  useNetWorthQuery,
} from '@/queries/ledger.queries';

interface PromptableWidgetProps {
  onQuickPrompt?: (prompt: string) => void;
}

export function GigPipelineWidget({ onQuickPrompt }: PromptableWidgetProps) {
  const gigsQuery = useGigsQuery();
  const gigs = gigsQuery.data ?? [];

  if (gigsQuery.isLoading) {
    return <div className="h-24 bg-muted rounded-sm animate-pulse" />;
  }

  if (gigs.length === 0) {
    return (
      <div className="space-y-3 py-1">
        <p className="text-xs text-muted-foreground">No gigs or freelance inflows logged yet.</p>
        {onQuickPrompt && (
          <button
            type="button"
            onClick={() => onQuickPrompt('Log a new side gig or client payment for me')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs bg-secondary hover:bg-muted border border-border rounded-sm text-foreground transition"
          >
            <span>Log a gig inflow</span>
            <ArrowUpRight className="w-3.5 h-3.5 text-muted-foreground" />
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="divide-y divide-border text-xs">
      {gigs.map((gig) => (
        <div key={gig.id} className="py-2 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="font-medium text-foreground truncate">{gig.clientName}</p>
            {gig.projectName && (
              <p className="text-[11px] text-muted-foreground truncate">{gig.projectName}</p>
            )}
          </div>
          <div className="text-right shrink-0 space-y-0.5">
            <p className="font-mono tabular-nums font-medium text-foreground">
              {formatMinorUnits(gig.expectedAmountMinor, gig.currency)}
            </p>
            <span
              className={`inline-block text-[10px] font-mono px-1.5 py-0.5 rounded-sm ${
                gig.status === 'PAID'
                  ? 'bg-success/10 text-success'
                  : 'bg-secondary text-muted-foreground'
              }`}
            >
              {gig.status}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}

export function CashWalletWidget({ onQuickPrompt }: PromptableWidgetProps) {
  const netWorthQuery = useNetWorthQuery();
  const currency = netWorthQuery.data?.baseCurrency ?? 'NGN';

  return (
    <div className="space-y-3">
      <div className="p-3.5 bg-secondary border border-border rounded-sm">
        <span className="text-[11px] uppercase tracking-wider text-muted-foreground block">
          Ledger Cash Balance
        </span>
        <p className="text-xl font-semibold font-mono tabular-nums text-foreground mt-0.5">
          {netWorthQuery.data
            ? formatMinorUnits(netWorthQuery.data.breakdown.cashWalletMinor, currency)
            : '—'}
        </p>
      </div>
      {onQuickPrompt && (
        <button
          type="button"
          onClick={() => onQuickPrompt('I want to reconcile my physical cash wallet balance')}
          className="w-full inline-flex items-center justify-between px-3 py-2 text-xs bg-secondary hover:bg-muted border border-border rounded-sm text-foreground transition"
        >
          <span>Reconcile physical cash count</span>
          <ArrowUpRight className="w-3.5 h-3.5 text-muted-foreground" />
        </button>
      )}
    </div>
  );
}

const USER_MONEY_ACCOUNT_TYPES = new Set<string>([
  'BANK',
  'CASH_WALLET',
  'INVESTMENT',
  'GOAL_SINKING_FUND',
  'CREDIT_CARD',
]);

export function AccountBalancesWidget() {
  const balancesQuery = useAccountBalancesQuery();
  const accounts = (balancesQuery.data ?? [])
    .filter((a) => USER_MONEY_ACCOUNT_TYPES.has(String(a.type)))
    .slice(0, 8);

  if (balancesQuery.isLoading) {
    return <div className="h-24 bg-muted rounded-sm animate-pulse" />;
  }

  if (accounts.length === 0) {
    return <p className="text-xs text-muted-foreground">No money accounts found.</p>;
  }

  return (
    <div className="divide-y divide-border text-xs">
      {accounts.map((a) => (
        <div key={a.accountId} className="py-2 flex items-center justify-between gap-3">
          <span className="text-foreground font-medium truncate">{a.name}</span>
          <span className="font-mono tabular-nums font-medium text-foreground shrink-0">
            {formatMinorUnits(a.nativeBalanceMinor, a.currency)}
          </span>
        </div>
      ))}
    </div>
  );
}

export function RecentJournalWidget() {
  const txQuery = useLedgerTransactionsQuery(6);
  const txs = txQuery.data ?? [];

  if (txQuery.isLoading) {
    return <div className="h-24 bg-muted rounded-sm animate-pulse" />;
  }

  if (txs.length === 0) {
    return <p className="text-xs text-muted-foreground">No posted ledger entries yet.</p>;
  }

  return (
    <div className="divide-y divide-border text-xs">
      {txs.map((tx) => (
        <div key={tx.id} className="py-2 flex items-center justify-between gap-3">
          <span className="font-medium text-foreground truncate">{tx.description}</span>
          <span className="text-[11px] font-mono text-muted-foreground shrink-0">
            {new Date(tx.occurredAt).toLocaleDateString()}
          </span>
        </div>
      ))}
    </div>
  );
}
