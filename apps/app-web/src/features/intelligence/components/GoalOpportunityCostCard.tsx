import { formatMinorUnits } from '@expense-cal/shared';
import { FileBarChart2 } from 'lucide-react';
import type { LeakageReport, LeakageSummary } from '@/api/analytics.api';
import { useGenerateAuditMutation } from '@/queries/analytics.queries';

interface GoalOpportunityCostCardProps {
  summary?: LeakageSummary;
  reports: LeakageReport[];
  days: number;
}

export function GoalOpportunityCostCard({
  summary,
  reports,
  days,
}: GoalOpportunityCostCardProps) {
  const auditMutation = useGenerateAuditMutation();

  return (
    <div className="space-y-4">
      <section className="bg-card border border-border rounded-sm p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-foreground">
            Goal Opportunity-Cost Simulator
          </h2>
          <button
            type="button"
            disabled={auditMutation.isPending}
            onClick={() => auditMutation.mutate(days)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-primary text-primary-foreground rounded-sm disabled:opacity-50"
          >
            <FileBarChart2 className="w-3.5 h-3.5" />
            {auditMutation.isPending ? 'Auditing...' : 'Save Audit Report'}
          </button>
        </div>

        {!summary || summary.goalOpportunityCosts.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            Create a goal (e.g. Car Fund or Annual Rent) to see how cutting leakage accelerates your target date.
          </p>
        ) : (
          <div className="divide-y divide-border border border-border rounded-sm">
            {summary.goalOpportunityCosts.map((g) => (
              <div key={g.goalId} className="p-3 flex items-center justify-between gap-3 text-xs">
                <div>
                  <p className="font-medium text-foreground">{g.goalName}</p>
                  <p className="text-muted-foreground">
                    50% leak cut frees{' '}
                    <span className="font-mono tabular-nums">
                      {formatMinorUnits(g.monthlyLeakCut50Minor, summary.baseCurrency)}/mo
                    </span>
                  </p>
                </div>
                <span className="px-2 py-0.5 rounded-sm bg-success/10 text-success font-mono tabular-nums font-medium">
                  {g.monthsSavedAt50PctCut > 0
                    ? `-${g.monthsSavedAt50PctCut} mo faster`
                    : 'On baseline'}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {reports.length > 0 && (
        <section className="bg-card border border-border rounded-sm p-5 space-y-3">
          <h2 className="text-sm font-semibold text-foreground">Latest Persisted Leakage Audit</h2>
          <p className="text-xs text-muted-foreground">{reports[0].summary}</p>
          <ul className="space-y-1.5">
            {reports[0].findingsJson.map((finding, idx) => (
              <li
                key={idx}
                className="text-xs text-foreground pl-3 border-l-2 border-accent leading-relaxed"
              >
                {finding}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
