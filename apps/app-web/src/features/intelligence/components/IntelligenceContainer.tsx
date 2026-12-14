import { useNavigate } from '@tanstack/react-router';
import {
  useLeakageReportsQuery,
  useLeakageSummaryQuery,
} from '@/queries/analytics.queries';
import { GoalOpportunityCostCard } from './GoalOpportunityCostCard';
import { LeakageMetricsStrip } from './LeakageMetricsStrip';
import { OperatorCommandPanel } from './OperatorCommandPanel';

interface IntelligenceContainerProps {
  days: number;
}

const DAY_WINDOWS = [30, 60, 90] as const;

export function IntelligenceContainer({ days }: IntelligenceContainerProps) {
  const navigate = useNavigate();
  const leakageQuery = useLeakageSummaryQuery(days);
  const reportsQuery = useLeakageReportsQuery();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            Leakage Intelligence &amp; AI Operator
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Deterministic leakage detection paired with a schema-verified AI operator that can
            create budgets, goals, gigs, accounts, and ledger entries without hallucination.
          </p>
        </div>

        <div className="inline-flex rounded-sm border border-border bg-card overflow-hidden divide-x divide-border">
          {DAY_WINDOWS.map((win) => (
            <button
              key={win}
              type="button"
              onClick={() =>
                void navigate({
                  to: '/intelligence',
                  search: { days: win },
                  replace: true,
                })
              }
              className={`px-3 py-1.5 text-xs font-mono tabular-nums font-medium ${
                days === win
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {win}d
            </button>
          ))}
        </div>
      </div>

      <LeakageMetricsStrip
        data={leakageQuery.data}
        isLoading={leakageQuery.isLoading}
        isError={leakageQuery.isError}
        onRetry={() => void leakageQuery.refetch()}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7">
          <OperatorCommandPanel />
        </div>
        <div className="lg:col-span-5">
          <GoalOpportunityCostCard
            summary={leakageQuery.data}
            reports={reportsQuery.data ?? []}
            days={days}
          />
        </div>
      </div>
    </div>
  );
}
