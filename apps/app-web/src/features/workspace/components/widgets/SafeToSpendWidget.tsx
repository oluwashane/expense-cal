import { formatMinorUnits } from '@expense-cal/shared';
import { ArrowUpRight, ShieldCheck } from 'lucide-react';
import { useSafeToSpendQuery } from '@/queries/analytics.queries';

interface SafeToSpendWidgetProps {
  onQuickPrompt?: (prompt: string) => void;
}

export function SafeToSpendWidget({ onQuickPrompt }: SafeToSpendWidgetProps) {
  const query = useSafeToSpendQuery();
  const data = query.data;

  if (query.isLoading || !data) {
    return <div className="h-44 bg-muted rounded-sm animate-pulse" />;
  }

  const series = data.dailySpendSeries;
  const values = series.map((pt) => Number(pt.spendMinor));
  const maxVal = Math.max(...values, 1);
  const width = 280;
  const height = 56;
  const points = values.map((v, i) => {
    const x = series.length > 1 ? (i / (series.length - 1)) * width : width / 2;
    const y = height - 6 - (v / maxVal) * (height - 14);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const polyline = points.join(' ');
  const areaPath =
    points.length > 1
      ? `M 0,${height} L ${points.join(' L ')} L ${width},${height} Z`
      : '';

  const scoreTone =
    data.healthScore >= 80
      ? 'bg-success/10 text-success border-success/25'
      : data.healthScore >= 60
        ? 'bg-accent/10 text-accent border-accent/25'
        : 'bg-destructive/10 text-destructive border-destructive/25';

  const isDeficit = BigInt(data.freeCashMinor) < 0n;

  return (
    <div className="space-y-3.5">
      <div className="p-3.5 bg-primary text-primary-foreground rounded-sm flex items-start justify-between gap-3">
        <div className="min-w-0">
          <span className="text-[10px] uppercase tracking-wider opacity-75 block">
            Safe to Spend Today ({data.daysLeftInMonth}d left in month)
          </span>
          <p className="text-2xl font-semibold font-mono tabular-nums mt-0.5 truncate">
            {formatMinorUnits(data.safeToSpendTodayMinor, data.baseCurrency)}
          </p>
        </div>
        <span
          className={`shrink-0 inline-flex items-center gap-1 text-[11px] font-mono tabular-nums px-2 py-0.5 rounded-sm border bg-card ${scoreTone}`}
        >
          <ShieldCheck className="w-3 h-3" />
          {data.healthScore}/100
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2 text-xs">
        <div className="p-2.5 bg-secondary border border-border rounded-sm min-w-0">
          <span className="text-[10px] uppercase tracking-wider text-muted-foreground block">
            Liquid Cash
          </span>
          <p className="font-mono tabular-nums font-semibold text-foreground truncate mt-0.5">
            {formatMinorUnits(data.liquidCashMinor, data.baseCurrency)}
          </p>
        </div>
        <div className="p-2.5 bg-secondary border border-border rounded-sm min-w-0">
          <span className="text-[10px] uppercase tracking-wider text-muted-foreground block">
            30d Reserved
          </span>
          <p
            className={`font-mono tabular-nums font-semibold truncate mt-0.5 ${
              isDeficit ? 'text-destructive' : 'text-foreground'
            }`}
          >
            {formatMinorUnits(data.committedMinor, data.baseCurrency)}
          </p>
        </div>
        <div className="p-2.5 bg-secondary border border-border rounded-sm min-w-0">
          <span className="text-[10px] uppercase tracking-wider text-muted-foreground block">
            Runway
          </span>
          <p className="font-mono tabular-nums font-semibold text-foreground mt-0.5">
            {data.runwayDays >= 999 ? '999+ d' : `${data.runwayDays} days`}
          </p>
        </div>
      </div>

      <div className="p-2.5 bg-card border border-border rounded-sm space-y-1.5">
        <div className="flex items-center justify-between text-[11px]">
          <span className="text-muted-foreground">14-Day Daily Burn Pulse</span>
          <span className="font-mono tabular-nums text-foreground">
            Avg {formatMinorUnits(data.avgDailyBurnMinor, data.baseCurrency)}/d
          </span>
        </div>
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-14 overflow-visible"
          aria-label="14-day daily spend sparkline"
        >
          {areaPath && <path d={areaPath} fill="currentColor" className="text-accent/10" />}
          {polyline && (
            <polyline
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="text-accent"
              points={polyline}
            />
          )}
        </svg>
      </div>

      {onQuickPrompt && (
        <button
          type="button"
          onClick={() =>
            onQuickPrompt(
              'Break down my Safe-to-Spend Today and show me how to increase my daily runway',
            )
          }
          className="w-full inline-flex items-center justify-between px-3 py-2 text-xs bg-secondary hover:bg-muted border border-border rounded-sm text-foreground transition"
        >
          <span>Optimize my Safe-to-Spend &amp; runway</span>
          <ArrowUpRight className="w-3.5 h-3.5 text-muted-foreground" />
        </button>
      )}
    </div>
  );
}
