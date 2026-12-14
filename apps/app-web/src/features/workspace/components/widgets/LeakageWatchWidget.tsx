import { formatMinorUnits } from '@expense-cal/shared';
import { ArrowUpRight } from 'lucide-react';
import { useLeakageSummaryQuery } from '@/queries/analytics.queries';

interface LeakageWatchWidgetProps {
  onQuickPrompt?: (prompt: string) => void;
}

export function LeakageWatchWidget({ onQuickPrompt }: LeakageWatchWidgetProps) {
  const leakageQuery = useLeakageSummaryQuery(30);
  const data = leakageQuery.data;

  if (leakageQuery.isLoading || !data) {
    return <div className="h-32 bg-muted rounded-sm animate-pulse" />;
  }

  const inflow = Number(data.totalInflowMinor);
  const expense = Number(data.totalExpenseMinor);
  const leak = Number(data.totalLeakageMinor);
  const maxVal = Math.max(inflow, expense, leak, 1);
  const leakagePct = expense > 0 ? Math.min(100, Math.round((leak / expense) * 100)) : 0;

  const bars = [
    { label: '30d Inflow', minor: data.totalInflowMinor, pct: (inflow / maxVal) * 100, tone: 'bg-success' },
    { label: '30d Spend', minor: data.totalExpenseMinor, pct: (expense / maxVal) * 100, tone: 'bg-primary' },
    { label: '30d Leakage', minor: data.totalLeakageMinor, pct: (leak / maxVal) * 100, tone: 'bg-destructive' },
  ];

  return (
    <div className="space-y-3.5">
      <div className="p-3 bg-destructive/10 border border-destructive/20 rounded-sm flex items-baseline justify-between gap-3">
        <div>
          <span className="text-[10px] uppercase tracking-wider text-destructive block">
            30-Day Leakage
          </span>
          <p className="text-xl font-semibold font-mono tabular-nums text-destructive mt-0.5">
            {formatMinorUnits(data.totalLeakageMinor, data.baseCurrency)}
          </p>
        </div>
        <span className="text-xs font-mono tabular-nums text-destructive bg-card px-2 py-0.5 border border-destructive/20 rounded-sm">
          {leakagePct}% of spend
        </span>
      </div>

      <div className="space-y-2">
        {bars.map((bar) => (
          <div key={bar.label} className="space-y-1 text-xs">
            <div className="flex justify-between gap-2">
              <span className="text-muted-foreground">{bar.label}</span>
              <span className="font-mono tabular-nums font-medium text-foreground">
                {formatMinorUnits(bar.minor, data.baseCurrency)}
              </span>
            </div>
            <div className="h-1.5 bg-secondary rounded-sm overflow-hidden">
              <div
                className={`h-full ${bar.tone} transition-all`}
                style={{ width: `${Math.max(bar.pct, Number(bar.minor) > 0 ? 4 : 0)}%` }}
              />
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-2 text-xs">
        <div className="p-2.5 bg-secondary border border-border rounded-sm min-w-0">
          <span className="text-[11px] text-muted-foreground block">Cash Gap</span>
          <p className="font-mono tabular-nums font-semibold text-foreground truncate">
            {formatMinorUnits(data.untrackedCashGapMinor, data.baseCurrency)}
          </p>
        </div>
        <div className="p-2.5 bg-secondary border border-border rounded-sm min-w-0">
          <span className="text-[11px] text-muted-foreground block">Micro-Spends</span>
          <p className="font-mono tabular-nums font-semibold text-foreground">
            {data.microSpendCount} tx
          </p>
        </div>
      </div>

      {onQuickPrompt && (
        <button
          type="button"
          onClick={() =>
            onQuickPrompt('Analyze my spending and cash gaps from the last 30 days for leakages')
          }
          className="w-full inline-flex items-center justify-between px-3 py-2 text-xs bg-secondary hover:bg-muted border border-border rounded-sm text-foreground transition"
        >
          <span>Run AI leakage diagnosis</span>
          <ArrowUpRight className="w-3.5 h-3.5 text-muted-foreground" />
        </button>
      )}
    </div>
  );
}
