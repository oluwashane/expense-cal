import { formatMinorUnits } from '@expense-cal/shared';
import { ArrowUpRight, SlidersHorizontal } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useLeakageSummaryQuery } from '@/queries/analytics.queries';
import { useGoalsQuery } from '@/queries/goals.queries';
import { useNetWorthQuery } from '@/queries/ledger.queries';

interface WhatIfSimulatorCardProps {
  onQuickPrompt?: (prompt: string) => void;
}

export function WhatIfSimulatorCard({ onQuickPrompt }: WhatIfSimulatorCardProps) {
  const netWorthQuery = useNetWorthQuery();
  const leakageQuery = useLeakageSummaryQuery(30);
  const goalsQuery = useGoalsQuery();

  const [saveRatePct, setSaveRatePct] = useState(35);
  const [leakCutPct, setLeakCutPct] = useState(60);

  const currency = netWorthQuery.data?.baseCurrency ?? 'NGN';
  const baseNetWorth = Math.max(0, Number(netWorthQuery.data?.netWorthMinor ?? '0'));
  const monthlyInflow = Math.max(Number(leakageQuery.data?.totalInflowMinor ?? '0'), 30_000_000);
  const monthlyExpense = Number(leakageQuery.data?.totalExpenseMinor ?? '0');
  const monthlyLeak = Number(leakageQuery.data?.totalLeakageMinor ?? '0');
  const topGoal = (goalsQuery.data ?? [])[0];

  const sim = useMemo(() => {
    const baselineMonthlyNet = Math.max(0, monthlyInflow - monthlyExpense);
    const routedSavings = Math.round((monthlyInflow * saveRatePct) / 100);
    const leakRecovered = Math.round((monthlyLeak * leakCutPct) / 100);
    const optimizedMonthlyNet = Math.max(baselineMonthlyNet, routedSavings) + leakRecovered;

    const months = [0, 2, 4, 6, 8, 10, 12];
    const basePoints = months.map((m) => baseNetWorth + baselineMonthlyNet * m);
    const optPoints = months.map((m) => baseNetWorth + optimizedMonthlyNet * m);
    const maxVal = Math.max(...optPoints, ...basePoints, 1);

    const toCoords = (pts: number[]) =>
      pts
        .map((val, i) => {
          const x = (i / (pts.length - 1)) * 280;
          const y = 84 - (val / maxVal) * 72;
          return `${x.toFixed(1)},${y.toFixed(1)}`;
        })
        .join(' ');

    const goalRemaining = topGoal ? Math.max(0, Number(topGoal.remainingMinor)) : 0;
    const monthsToGoal =
      goalRemaining > 0 && optimizedMonthlyNet > 0
        ? Math.ceil(goalRemaining / optimizedMonthlyNet)
        : null;

    return {
      optimizedMonthlyNet,
      leakRecovered,
      projected12m: optPoints[optPoints.length - 1],
      extra12m: optPoints[optPoints.length - 1] - basePoints[basePoints.length - 1],
      baseLine: toCoords(basePoints),
      optLine: toCoords(optPoints),
      optArea: `0,88 ${toCoords(optPoints)} 280,88`,
      monthsToGoal,
    };
  }, [baseNetWorth, leakCutPct, monthlyExpense, monthlyInflow, monthlyLeak, saveRatePct, topGoal]);

  return (
    <section className="p-4 bg-card border border-border rounded-sm space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="w-6 h-6 rounded-sm bg-accent/10 text-accent flex items-center justify-center">
            <SlidersHorizontal className="w-3.5 h-3.5" />
          </span>
          <div>
            <h3 className="text-xs font-semibold text-foreground">
              12-Month What-If Wealth Simulator
            </h3>
            <p className="text-[11px] text-muted-foreground">
              Drag sliders to see how routing income &amp; cutting leakage accelerates your wealth.
            </p>
          </div>
        </div>
        <div className="text-right">
          <span className="text-[10px] uppercase tracking-wider text-muted-foreground block">
            12-Mo Projected
          </span>
          <span className="text-sm font-semibold font-mono tabular-nums text-accent">
            {formatMinorUnits(String(Math.round(sim.projected12m)), currency)}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
        <div className="space-y-3 text-xs">
          <label className="block space-y-1">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Route monthly inflow to savings</span>
              <span className="font-mono tabular-nums font-semibold text-foreground">
                {saveRatePct}%
              </span>
            </div>
            <input
              type="range"
              min={10}
              max={75}
              step={5}
              value={saveRatePct}
              onChange={(e) => setSaveRatePct(Number(e.target.value))}
              className="w-full accent-accent cursor-pointer"
            />
          </label>

          <label className="block space-y-1">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Cut detected leakage by</span>
              <span className="font-mono tabular-nums font-semibold text-success">
                {leakCutPct}% (+{formatMinorUnits(String(sim.leakRecovered), currency)}/mo)
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={10}
              value={leakCutPct}
              onChange={(e) => setLeakCutPct(Number(e.target.value))}
              className="w-full accent-accent cursor-pointer"
            />
          </label>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px]">
            <span className="font-mono tabular-nums text-success">
              +{formatMinorUnits(String(Math.max(0, Math.round(sim.extra12m))), currency)} extra in 12 mo
            </span>
            {topGoal && sim.monthsToGoal && (
              <span className="font-mono tabular-nums text-foreground">
                {topGoal.name}: ~{sim.monthsToGoal} mo
              </span>
            )}
          </div>
        </div>

        <div className="p-3 bg-secondary/60 border border-border rounded-sm space-y-2">
          <svg viewBox="0 0 280 92" className="w-full h-24 overflow-visible">
            <polygon points={sim.optArea} className="fill-accent/15" />
            <polyline fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="4 4" className="text-muted-foreground" points={sim.baseLine} />
            <polyline fill="none" stroke="currentColor" strokeWidth="2.5" className="text-accent" points={sim.optLine} />
          </svg>
          <div className="flex items-center justify-between text-[10px] font-mono text-muted-foreground">
            <span>Now</span>
            <span>6 mo</span>
            <span>12 mo (Optimized vs Current)</span>
          </div>
        </div>
      </div>

      {onQuickPrompt && (
        <button
          type="button"
          onClick={() =>
            onQuickPrompt(
              `Save a custom plan card titled "12-Month Growth Plan" routing ${saveRatePct}% of monthly inflow to savings and cutting leakage by ${leakCutPct}% (${formatMinorUnits(String(sim.optimizedMonthlyNet), currency)}/mo target)`,
            )
          }
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-primary text-primary-foreground rounded-sm hover:opacity-90 transition"
        >
          <span>Apply this plan to my Adaptive Screen</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </button>
      )}
    </section>
  );
}
