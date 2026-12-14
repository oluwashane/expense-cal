import { useGigsQuery } from '@/queries/gigs.queries';
import { useAccountBalancesQuery } from '@/queries/ledger.queries';
import { GigForm } from './GigForm';
import { GigList } from './GigList';

interface GigsContainerProps {
  baseCurrency: string;
}

export function GigsContainer({ baseCurrency }: GigsContainerProps) {
  const gigsQuery = useGigsQuery();
  const balancesQuery = useAccountBalancesQuery();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          Gig &amp; Freelance Inflow Pipeline
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Track client invoices and mark gigs paid to post balanced multi-leg auto-splits to your ledger.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <GigForm accounts={balancesQuery.data ?? []} defaultCurrency={baseCurrency} />
        <div className="lg:col-span-2">
          <GigList
            gigs={gigsQuery.data ?? []}
            accounts={balancesQuery.data ?? []}
            isLoading={gigsQuery.isLoading}
            isError={gigsQuery.isError}
            onRetry={() => void gigsQuery.refetch()}
          />
        </div>
      </div>
    </div>
  );
}
