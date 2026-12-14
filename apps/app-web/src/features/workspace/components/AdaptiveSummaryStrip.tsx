import { formatMinorUnits } from '@expense-cal/shared';
import { useLeakageSummaryQuery, useSafeToSpendQuery } from '@/queries/analytics.queries';
import { useNetWorthQuery } from '@/queries/ledger.queries';

interface AdaptiveSummaryStripProps {
  expanded: boolean;
}

export function AdaptiveSummaryStrip({ expanded }: AdaptiveSummaryStripProps) {
  const netWorthQuery = useNetWorthQuery();
  const leakageQuery = useLeakageSummaryQuery(30);
  const safeQuery = useSafeToSpendQuery();

  const currency =
    safeQuery.data?.baseCurrency ??
    netWorthQuery.data?.baseCurrency ??
    leakageQuery.data?.baseCurrency ??
    'NGN';
  const leakageMinor = leakageQuery.data?.totalLeakageMinor ?? '0';
  const hasLeakage = Number(leakageMinor) > 0;

  const stats = [
    {
      label: 'Safe Today',
      value: safeQuery.data
        ? formatMinorUnits(safeQuery.data.safeToSpendTodayMinor, currency)
        : '—',
      tone: 'text-foreground',
      accent: true,
    },
    {
      label: 'Net Worth',
      value: netWorthQuery.data
        ? formatMinorUnits(netWorthQuery.data.netWorthMinor, currency)
        : '—',
      tone: 'text-foreground',
      accent: false,
    },
    {
      label: 'Runway',
      value: safeQuery.data
        ? safeQuery.data.runwayDays >= 999
          ? '999+ days'
          : `${safeQuery.data.runwayDays} days`
        : '—',
      tone: 'text-accent',
      accent: false,
    },
    {
      label: '30d Leakage',
      value: leakageQuery.data ? formatMinorUnits(leakageMinor, currency) : '—',
      tone: hasLeakage ? 'text-destructive' : 'text-muted-foreground',
      accent: false,
    },
  ];

  return (
    <div
      className={`grid gap-2.5 ${
        expanded ? 'grid-cols-2 lg:grid-cols-4' : 'grid-cols-2'
      }`}
    >
      {stats.map((s) => (
        <div
          key={s.label}
          className={`px-3.5 py-2.5 rounded-sm border min-w-0 ${
            s.accent
              ? 'bg-primary text-primary-foreground border-primary'
              : 'bg-card border-border'
          }`}
        >
          <span
            className={`text-[10px] uppercase tracking-wider block ${
              s.accent ? 'opacity-75' : 'text-muted-foreground'
            }`}
          >
            {s.label}
          </span>
          <p
            className={`text-sm font-semibold font-mono tabular-nums truncate mt-0.5 ${
              s.accent ? 'text-primary-foreground' : s.tone
            }`}
            title={s.value}
          >
            {s.value}
          </p>
        </div>
      ))}
    </div>
  );
}
