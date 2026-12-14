import { AccountType, formatMinorUnits } from '@expense-cal/shared';
import { Plus } from 'lucide-react';
import { useBudgetsQuery } from '@/queries/budgets.queries';
import { useContributeGoalMutation, useGoalsQuery } from '@/queries/goals.queries';
import { useAccountBalancesQuery } from '@/queries/ledger.queries';

interface PromptableWidgetProps {
  onQuickPrompt?: (prompt: string) => void;
}

export function BudgetPaceWidget({ onQuickPrompt }: PromptableWidgetProps) {
  const budgetsQuery = useBudgetsQuery();
  const budgets = budgetsQuery.data ?? [];

  if (budgetsQuery.isLoading) {
    return <div className="h-24 bg-muted rounded-sm animate-pulse" />;
  }

  if (budgets.length === 0) {
    return (
      <div className="space-y-3 py-1">
        <p className="text-xs text-muted-foreground">
          No monthly spending caps set yet.
        </p>
        {onQuickPrompt && (
          <button
            type="button"
            onClick={() => onQuickPrompt('Create a 150k monthly budget for Essential Needs')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs bg-secondary hover:bg-muted border border-border rounded-sm text-foreground transition"
          >
            <Plus className="w-3.5 h-3.5" />
            Set a monthly budget
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {budgets.map((b) => {
        const barColor =
          b.percentUsed >= 100
            ? 'bg-destructive'
            : b.percentUsed >= 80
              ? 'bg-warning'
              : 'bg-accent';
        return (
          <div key={b.id} className="space-y-1.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="font-medium text-foreground truncate">{b.name}</span>
              <span className="font-mono tabular-nums text-muted-foreground shrink-0">
                {b.percentUsed.toFixed(0)}%
              </span>
            </div>
            <div className="h-2 bg-secondary rounded-sm overflow-hidden">
              <div
                className={`h-full ${barColor} transition-all`}
                style={{ width: `${Math.min(100, b.percentUsed)}%` }}
              />
            </div>
            <div className="flex justify-between text-[11px] font-mono tabular-nums text-muted-foreground">
              <span>Spent: {formatMinorUnits(b.spentMinor, b.currency)}</span>
              <span>Cap: {formatMinorUnits(b.limitMinor, b.currency)}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function GoalTrackerWidget({ onQuickPrompt }: PromptableWidgetProps) {
  const goalsQuery = useGoalsQuery();
  const balancesQuery = useAccountBalancesQuery();
  const contributeMutation = useContributeGoalMutation();
  const goals = goalsQuery.data ?? [];
  const bankAcc = (balancesQuery.data ?? []).find((a) => a.type === AccountType.BANK);

  if (goalsQuery.isLoading) {
    return <div className="h-24 bg-muted rounded-sm animate-pulse" />;
  }

  if (goals.length === 0) {
    return (
      <div className="space-y-3 py-1">
        <p className="text-xs text-muted-foreground">
          No savings or purchase targets tracked yet.
        </p>
        {onQuickPrompt && (
          <button
            type="button"
            onClick={() => onQuickPrompt('Help me set up a savings goal for my top target')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs bg-secondary hover:bg-muted border border-border rounded-sm text-foreground transition"
          >
            <Plus className="w-3.5 h-3.5" />
            Create a savings goal
          </button>
        )}
      </div>
    );
  }

  const quickSteps = ['10000', '50000'];

  return (
    <div className="space-y-4">
      {goals.map((g) => (
        <div key={g.id} className="space-y-2 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="font-medium text-foreground truncate">{g.name}</span>
            <span className="font-mono tabular-nums font-medium text-accent shrink-0">
              {g.percentComplete.toFixed(1)}%
            </span>
          </div>
          <div className="h-2 bg-secondary rounded-sm overflow-hidden">
            <div
              className="h-full bg-accent transition-all"
              style={{ width: `${Math.min(100, g.percentComplete)}%` }}
            />
          </div>
          <div className="flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums text-muted-foreground">
            <span>{formatMinorUnits(g.currentAmountMinor, g.currency)}</span>
            <span>Target: {formatMinorUnits(g.targetAmountMinor, g.currency)}</span>
          </div>
          {bankAcc && (
            <div className="flex items-center gap-1.5 pt-0.5">
              {quickSteps.map((amt) => (
                <button
                  key={amt}
                  type="button"
                  disabled={contributeMutation.isPending}
                  onClick={() =>
                    contributeMutation.mutate({
                      id: g.id,
                      payload: {
                        sourceAccountId: bankAcc.accountId,
                        amount: amt,
                        memo: `Quick fund ${g.name}`,
                      },
                    })
                  }
                  className="px-2 py-1 text-[11px] font-mono bg-secondary hover:bg-muted border border-border rounded-sm text-foreground disabled:opacity-50 transition"
                >
                  +{Number(amt) / 1000}k
                </button>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
