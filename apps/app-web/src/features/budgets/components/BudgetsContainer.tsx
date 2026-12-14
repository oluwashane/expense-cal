import { useBudgetsQuery } from '@/queries/budgets.queries';
import { BudgetCardList } from './BudgetCardList';
import { BudgetForm } from './BudgetForm';

interface BudgetsContainerProps {
  baseCurrency: string;
}

export function BudgetsContainer({ baseCurrency }: BudgetsContainerProps) {
  const budgetsQuery = useBudgetsQuery();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          Envelope Budgets &amp; Burn Pace
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Actual spend and end-of-month pace computed deterministically from your posted ledger.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <BudgetForm defaultCurrency={baseCurrency} />
        <div className="lg:col-span-2">
          <BudgetCardList
            budgets={budgetsQuery.data ?? []}
            isLoading={budgetsQuery.isLoading}
            isError={budgetsQuery.isError}
            onRetry={() => void budgetsQuery.refetch()}
          />
        </div>
      </div>
    </div>
  );
}
