import { formatMinorUnits } from '@expense-cal/shared';
import { SlidersHorizontal, Sparkles } from 'lucide-react';
import { useLeakageSummaryQuery } from '@/queries/analytics.queries';
import { useGoalsQuery } from '@/queries/goals.queries';
import { useNetWorthQuery } from '@/queries/ledger.queries';

interface AdaptiveDailyBriefProps {
  simulatorOpen: boolean;
  onToggleSimulator: () => void;
  onQuickPrompt?: (prompt: string) => void;
}

export function AdaptiveDailyBrief({
  simulatorOpen,
  onToggleSimulator,
  onQuickPrompt,
}: AdaptiveDailyBriefProps) {
  const netWorthQuery = useNetWorthQuery();
  const leakageQuery = useLeakageSummaryQuery(30);
  const goalsQuery = useGoalsQuery();

  const leakage = leakageQuery.data;
  const currency = netWorthQuery.data?.baseCurrency ?? leakage?.baseCurrency ?? 'NGN';
  if (!leakage) return null;

  const inflow = Number(leakage.totalInflowMinor);
  const expense = Number(leakage.totalExpenseMinor);
  const leak = Number(leakage.totalLeakageMinor);
  const surplus = Math.max(0, inflow - expense);
  const retainPct = inflow > 0 ? Math.max(0, Math.round((surplus / inflow) * 100)) : 0;
  const leakPct = expense > 0 ? Math.round((leak / expense) * 100) : 0;
  const topGoal = (goalsQuery.data ?? [])[0];

  const headline =
    inflow > 0
      ? `You retained ${retainPct}% (${formatMinorUnits(String(surplus), currency)}) of your 30d inflow${
          leak > 0
            ? `, while ${formatMinorUnits(String(leak), currency)} (${leakPct}% of spend) leaked.`
            : ' with zero detected leakage.'
        }`
      : 'Log your next income or expense to unlock live surplus and burn-rate insights.';

  return (
    <div className="p-3.5 bg-card border border-border rounded-sm flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-start gap-2.5 min-w-0 flex-1">
        <span className="w-6 h-6 rounded-sm bg-accent/10 text-accent flex items-center justify-center shrink-0 mt-0.5">
          <Sparkles className="w-3.5 h-3.5" />
        </span>
        <div className="min-w-0">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-accent block">
            Live Financial Brief
          </span>
          <p className="text-xs text-foreground leading-relaxed">{headline}</p>
        </div>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={onToggleSimulator}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs rounded-sm border transition ${
            simulatorOpen
              ? 'bg-primary text-primary-foreground border-primary font-medium'
              : 'bg-secondary border-border text-foreground hover:bg-muted'
          }`}
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          What-If Simulator
        </button>
        {onQuickPrompt && surplus > 0 && (
          <button
            type="button"
            onClick={() =>
              onQuickPrompt(
                topGoal
                  ? `Create an action plan to route part of my 30d surplus toward my ${topGoal.name} goal and cut my ${formatMinorUnits(String(leak), currency)} leakage`
                  : `Suggest how I should allocate my ${formatMinorUnits(String(surplus), currency)} 30d surplus and eliminate my ${formatMinorUnits(String(leak), currency)} leakage`,
              )
            }
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium bg-accent text-accent-foreground rounded-sm hover:opacity-95 transition"
          >
            Optimize
          </button>
        )}
      </div>
    </div>
  );
}
