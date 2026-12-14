import { createFileRoute } from '@tanstack/react-router';
import { GigsContainer } from '@/features/gigs';
import { useCurrentUserQuery } from '@/queries/auth.queries';

export const Route = createFileRoute('/_dashboard/gigs')({
  component: GigsRoute,
});

function GigsRoute() {
  const meQuery = useCurrentUserQuery();
  return <GigsContainer baseCurrency={meQuery.data?.baseCurrency ?? 'NGN'} />;
}
