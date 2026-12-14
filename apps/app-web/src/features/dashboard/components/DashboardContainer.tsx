import {
  useAccountBalancesQuery,
  useLedgerTransactionsQuery,
  useNetWorthQuery,
} from '@/queries/ledger.queries';
import { AccountBalancesTable } from './AccountBalancesTable';
import { CashReconcileCard } from './CashReconcileCard';
import { LedgerJournalList } from './LedgerJournalList';
import { NetWorthStrip } from './NetWorthStrip';
import { QuickPostForm } from './QuickPostForm';

interface DashboardContainerProps {
  baseCurrency: string;
  limit: number;
}

export function DashboardContainer({ baseCurrency, limit }: DashboardContainerProps) {
  const netWorthQuery = useNetWorthQuery();
  const balancesQuery = useAccountBalancesQuery();
  const transactionsQuery = useLedgerTransactionsQuery(limit);

  return (
    <div className="space-y-6">
      <NetWorthStrip
        data={netWorthQuery.data}
        baseCurrency={netWorthQuery.data?.baseCurrency ?? baseCurrency}
        isLoading={netWorthQuery.isLoading}
        isError={netWorthQuery.isError}
        onRetry={() => void netWorthQuery.refetch()}
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="space-y-6">
          <QuickPostForm accounts={balancesQuery.data ?? []} />
          <CashReconcileCard accounts={balancesQuery.data ?? []} />
        </div>
        <AccountBalancesTable
          accounts={balancesQuery.data ?? []}
          isLoading={balancesQuery.isLoading}
          isError={balancesQuery.isError}
          onRetry={() => void balancesQuery.refetch()}
        />
      </div>

      <LedgerJournalList
        transactions={transactionsQuery.data ?? []}
        isLoading={transactionsQuery.isLoading}
        isError={transactionsQuery.isError}
        onRetry={() => void transactionsQuery.refetch()}
      />
    </div>
  );
}
