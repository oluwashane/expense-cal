import { formatMinorUnits } from '@expense-cal/shared';
import type { LeakageSummary } from '@/api/analytics.api';

interface LeakageMetricsStripProps {
  data?: LeakageSummary;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
}

export function LeakageMetricsStrip({
  data,
  isLoading,
  isError,
  onRetry,
}: LeakageMetricsStripProps) {
  if (isLoading) {
    return (
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((slot) => (
          <div key={slot} className="h-24 bg-muted border border-border rounded-sm animate-pulse" />
        ))}
      </section>
    );
  }

  if (isError || !data) {
    return (
      <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-sm flex items-center justify-between">
        <p className="text-xs text-destructive">Failed to compute leakage metrics.</p>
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

  return (
    <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <div className="p-4 bg-card border border-border rounded-sm">
        <p className="text-xs text-muted-foreground">Flagged Leakage ({data.periodDays}d)</p>
        <p className="text-xl font-semibold font-mono tabular-nums text-destructive mt-1">
          {formatMinorUnits(data.totalLeakageMinor, data.baseCurrency)}
        </p>
        <p className="text-xs text-muted-foreground mt-0.5 font-mono tabular-nums">
          {data.leakageShareOfInflowPct.toFixed(1)}% of inflow
        </p>
      </div>

      <div className="p-4 bg-card border border-border rounded-sm">
        <p className="text-xs text-muted-foreground">Untracked Cash Gap</p>
        <p className="text-xl font-semibold font-mono tabular-nums text-foreground mt-1">
          {formatMinorUnits(data.untrackedCashGapMinor, data.baseCurrency)}
        </p>
      </div>

      <div className="p-4 bg-card border border-border rounded-sm">
        <p className="text-xs text-muted-foreground">
          Micro-Spends ({data.microSpendCount} tx)
        </p>
        <p className="text-xl font-semibold font-mono tabular-nums text-foreground mt-1">
          {formatMinorUnits(data.microSpendTotalMinor, data.baseCurrency)}
        </p>
      </div>

      <div className="p-4 bg-card border border-border rounded-sm">
        <p className="text-xs text-muted-foreground">Post-Gig Spend Spike</p>
        <p
          className={`text-xl font-semibold font-mono tabular-nums mt-1 ${
            data.postGigSpendSpikePct > 15 ? 'text-warning' : 'text-success'
          }`}
        >
          {data.postGigSpendSpikePct >= 0 ? '+' : ''}
          {data.postGigSpendSpikePct.toFixed(1)}%
        </p>
      </div>
    </section>
  );
}
