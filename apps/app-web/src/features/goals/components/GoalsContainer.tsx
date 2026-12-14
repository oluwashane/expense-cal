import { useGoalsQuery } from '@/queries/goals.queries';
import { useAccountBalancesQuery } from '@/queries/ledger.queries';
import { GoalCardList } from './GoalCardList';
import { GoalForm } from './GoalForm';

export function GoalsContainer() {
  const goalsQuery = useGoalsQuery();
  const balancesQuery = useAccountBalancesQuery();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          Goals, Rent Reserves &amp; Investments
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Fund big purchases like a car or annual rent via double-entry transfers that preserve your Net Worth.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <GoalForm accounts={balancesQuery.data ?? []} />
        <div className="lg:col-span-2">
          <GoalCardList
            goals={goalsQuery.data ?? []}
            accounts={balancesQuery.data ?? []}
            isLoading={goalsQuery.isLoading}
            isError={goalsQuery.isError}
            onRetry={() => void goalsQuery.refetch()}
          />
        </div>
      </div>
    </div>
  );
}
