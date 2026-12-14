import { AccountType, formatMinorUnits } from '@expense-cal/shared';
import { ArrowUpRight } from 'lucide-react';
import { useState } from 'react';
import type { GoalProgress } from '@/api/goals.api';
import type { AccountBalance } from '@/api/ledger.api';
import { useContributeGoalMutation } from '@/queries/goals.queries';

interface GoalCardListProps {
  goals: GoalProgress[];
  accounts: AccountBalance[];
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
}

export function GoalCardList({
  goals,
  accounts,
  isLoading,
  isError,
  onRetry,
}: GoalCardListProps) {
  const contributeMutation = useContributeGoalMutation();
  const [amounts, setAmounts] = useState<Record<string, string>>({});
  const bankAcc = accounts.find((a) => a.type === AccountType.BANK);

  if (isLoading) {
    return (
      <div className="space-y-3">
        {[1, 2].map((s) => (
          <div key={s} className="h-32 bg-muted border border-border rounded-sm animate-pulse" />
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-sm flex items-center justify-between">
        <p className="text-xs text-destructive">Failed to load goals.</p>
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

  if (goals.length === 0) {
    return (
      <div className="p-6 bg-card border border-border rounded-sm text-sm text-muted-foreground">
        No goals yet. Link your Car Goal Fund, Rent Sinking Fund, or Investment Portfolio to track progress.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {contributeMutation.error && (
        <div className="p-3 text-xs text-destructive bg-destructive/10 border border-destructive/20 rounded-sm">
          {contributeMutation.error.message}
        </div>
      )}

      {goals.map((goal) => (
        <article key={goal.id} className="bg-card border border-border rounded-sm p-5 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-foreground">{goal.name}</h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                {goal.accountName} · {goal.priority}
                {goal.targetDate ? ` · Due ${new Date(goal.targetDate).toLocaleDateString()}` : ''}
              </p>
            </div>
            <span className="text-xs font-mono tabular-nums font-semibold px-2 py-0.5 rounded-sm bg-secondary border border-border">
              {goal.percentComplete.toFixed(1)}%
            </span>
          </div>

          <div className="h-2 bg-muted rounded-sm overflow-hidden">
            <div className="h-full bg-accent" style={{ width: `${goal.percentComplete}%` }} />
          </div>

          <div className="grid grid-cols-3 gap-2 text-xs">
            <div>
              <span className="text-muted-foreground block">Saved</span>
              <span className="font-mono tabular-nums font-medium text-foreground">
                {formatMinorUnits(goal.currentAmountMinor, goal.currency)}
              </span>
            </div>
            <div>
              <span className="text-muted-foreground block">Target</span>
              <span className="font-mono tabular-nums font-medium text-foreground">
                {formatMinorUnits(goal.targetAmountMinor, goal.currency)}
              </span>
            </div>
            <div className="text-right">
              <span className="text-muted-foreground block">Needed / Mo</span>
              <span className="font-mono tabular-nums font-medium text-foreground">
                {goal.requiredMonthlyMinor
                  ? formatMinorUnits(goal.requiredMonthlyMinor, goal.currency)
                  : '—'}
              </span>
            </div>
          </div>

          {bankAcc && (
            <div className="pt-3 border-t border-border flex items-center gap-2">
              <input
                type="text"
                inputMode="decimal"
                placeholder="Amount to fund from Main Bank"
                value={amounts[goal.id] ?? ''}
                onChange={(e) => setAmounts((prev) => ({ ...prev, [goal.id]: e.target.value }))}
                className="flex-1 px-2.5 py-1.5 text-xs font-mono tabular-nums bg-background border border-input rounded-sm"
              />
              <button
                type="button"
                disabled={contributeMutation.isPending || !(amounts[goal.id] ?? '').trim()}
                onClick={() => {
                  const amt = (amounts[goal.id] ?? '').trim();
                  if (!amt) return;
                  contributeMutation.mutate(
                    {
                      id: goal.id,
                      payload: { sourceAccountId: bankAcc.accountId, amount: amt },
                    },
                    {
                      onSuccess: () => setAmounts((prev) => ({ ...prev, [goal.id]: '' })),
                    },
                  );
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-primary text-primary-foreground rounded-sm disabled:opacity-50"
              >
                <ArrowUpRight className="w-3.5 h-3.5" />
                Fund Goal
              </button>
            </div>
          )}
        </article>
      ))}
    </div>
  );
}
