import { createFileRoute } from '@tanstack/react-router';
import { BudgetsContainer } from '@/features/budgets';
import { useCurrentUserQuery } from '@/queries/auth.queries';

export const Route = createFileRoute('/_dashboard/budgets')({
  component: BudgetsRoute,
});

function BudgetsRoute() {
  const meQuery = useCurrentUserQuery();
  return <BudgetsContainer baseCurrency={meQuery.data?.baseCurrency ?? 'NGN'} />;
}
