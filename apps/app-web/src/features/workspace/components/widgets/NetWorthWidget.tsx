import { formatMinorUnits } from '@expense-cal/shared';
import { useNetWorthQuery } from '@/queries/ledger.queries';

const SEGMENTS = [
  { key: 'bankMinor', label: 'Bank', stroke: 'stroke-accent', dot: 'bg-accent' },
  { key: 'cashWalletMinor', label: 'Cash', stroke: 'stroke-foreground', dot: 'bg-foreground' },
  { key: 'investmentsMinor', label: 'Invest', stroke: 'stroke-success', dot: 'bg-success' },
  { key: 'goalFundsMinor', label: 'Goals', stroke: 'stroke-warning', dot: 'bg-warning' },
] as const;

export function NetWorthWidget() {
  const netWorthQuery = useNetWorthQuery();
  const data = netWorthQuery.data;

  if (netWorthQuery.isLoading) {
    return <div className="h-40 bg-muted rounded-sm animate-pulse" />;
  }

  const currency = data?.baseCurrency ?? 'NGN';
  const totalMinor = data?.netWorthMinor ?? '0';
  const totalNum = Math.max(0, Number(totalMinor));
  const circumference = 2 * Math.PI * 34;

  let offset = 0;
  const rows = SEGMENTS.map((seg) => {
    const minor = data?.breakdown[seg.key] ?? '0';
    const val = Math.max(0, Number(minor));
    const pct = totalNum > 0 ? (val / totalNum) * 100 : 0;
    const dash = (pct / 100) * circumference;
    const segOffset = offset;
    offset += dash;
    return { ...seg, minor, pct, dash, segOffset };
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4">
        <div className="relative w-24 h-24 shrink-0">
          <svg viewBox="0 0 84 84" className="w-24 h-24 -rotate-90">
            <circle
              cx="42"
              cy="42"
              r="34"
              fill="none"
              strokeWidth="8"
              className="stroke-secondary"
            />
            {rows.map(
              (r) =>
                r.dash > 0 && (
                  <circle
                    key={r.key}
                    cx="42"
                    cy="42"
                    r="34"
                    fill="none"
                    strokeWidth="8"
                    strokeDasharray={`${r.dash} ${circumference}`}
                    strokeDashoffset={-r.segOffset}
                    className={r.stroke}
                  />
                ),
            )}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-[10px] font-mono text-muted-foreground">{currency}</span>
            <span className="text-[11px] font-semibold font-mono text-foreground">
              {totalNum > 0 ? '100%' : '0%'}
            </span>
          </div>
        </div>

        <div className="min-w-0 flex-1 space-y-1">
          <span className="text-[10px] uppercase tracking-wider text-muted-foreground block">
            Total Net Worth
          </span>
          <p className="text-2xl font-semibold font-mono tabular-nums tracking-tight text-foreground break-all">
            {formatMinorUnits(totalMinor, currency)}
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            {rows.map((r) => (
              <span
                key={r.key}
                className="inline-flex items-center gap-1 text-[11px] text-muted-foreground"
              >
                <span className={`w-2 h-2 rounded-full ${r.dot}`} />
                {r.label} {r.pct.toFixed(0)}%
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="divide-y divide-border text-xs">
        {rows.map((r) => (
          <div key={r.key} className="py-1.5 flex items-center justify-between gap-3">
            <span className="text-muted-foreground">{r.label}</span>
            <span className="font-mono tabular-nums font-medium text-foreground">
              {formatMinorUnits(r.minor, currency)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
