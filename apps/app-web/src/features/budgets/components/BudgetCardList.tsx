import { BudgetAlertState, formatMinorUnits } from '@expense-cal/shared';
import { Trash2 } from 'lucide-react';
import type { BudgetStatus } from '@/api/budgets.api';
import { useDeactivateBudgetMutation } from '@/queries/budgets.queries';

interface BudgetCardListProps {
  budgets: BudgetStatus[];
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
}

function alertBadgeClass(state: BudgetAlertState): string {
  switch (state) {
    case BudgetAlertState.BREACHED_100:
      return 'bg-destructive/10 text-destructive';
    case BudgetAlertState.CRITICAL_90:
    case BudgetAlertState.WARNING_75:
      return 'bg-warning/10 text-warning';
    default:
      return 'bg-success/10 text-success';
  }
}

export function BudgetCardList({ budgets, isLoading, isError, onRetry }: BudgetCardListProps) {
  const deactivateMutation = useDeactivateBudgetMutation();

  if (isLoading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map((s) => (
          <div key={s} className="h-28 bg-muted border border-border rounded-sm animate-pulse" />
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-sm flex items-center justify-between">
        <p className="text-xs text-destructive">Unable to load budgets.</p>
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

  if (budgets.length === 0) {
    return (
      <div className="p-6 bg-card border border-border rounded-sm text-sm text-muted-foreground">
        No monthly budgets configured yet. Add your first envelope on the left to track burn pace.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {budgets.map((b) => {
        const clampedPct = Math.min(100, Math.max(0, b.percentUsed));
        return (
          <article key={b.id} className="bg-card border border-border rounded-sm p-5 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-foreground">{b.name}</h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {b.lifeBucket ?? 'Account'} · {b.period}
                  {b.rolloverEnabled ? ' · Rollover' : ''}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span
                  className={`text-xs font-medium px-2 py-0.5 rounded-sm font-mono tabular-nums ${alertBadgeClass(b.alertState)}`}
                >
                  {b.percentUsed.toFixed(1)}%
                </span>
                <button
                  type="button"
                  onClick={() => deactivateMutation.mutate(b.id)}
                  className="p-1 text-muted-foreground hover:text-destructive"
                  title="Remove budget"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="h-2 bg-muted rounded-sm overflow-hidden">
              <div
                className={`h-full ${
                  b.percentUsed >= 100
                    ? 'bg-destructive'
                    : b.percentUsed >= 75
                      ? 'bg-warning'
                      : 'bg-accent'
                }`}
                style={{ width: `${clampedPct}%` }}
              />
            </div>

            <div className="grid grid-cols-3 gap-2 text-xs pt-1">
              <div>
                <span className="text-muted-foreground block">Spent</span>
                <span className="font-mono tabular-nums font-medium text-foreground">
                  {formatMinorUnits(b.spentMinor, b.currency)}
                </span>
              </div>
              <div>
                <span className="text-muted-foreground block">Remaining</span>
                <span className="font-mono tabular-nums font-medium text-foreground">
                  {formatMinorUnits(b.remainingMinor, b.currency)}
                </span>
              </div>
              <div className="text-right">
                <span className="text-muted-foreground block">Month-End Pace</span>
                <span className="font-mono tabular-nums font-medium text-foreground">
                  {formatMinorUnits(b.projectedPeriodEndMinor, b.currency)}
                </span>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
