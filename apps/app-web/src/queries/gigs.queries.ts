import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createGigRequest, fetchGigs, markGigPaidRequest } from '@/api/gigs.api';
import { ledgerQueryKeys } from './ledger.queries';

export const gigQueryKeys = {
  all: ['gigs'] as const,
};

export function useGigsQuery() {
  return useQuery({
    queryKey: gigQueryKeys.all,
    queryFn: fetchGigs,
  });
}

export function useCreateGigMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createGigRequest,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: gigQueryKeys.all });
    },
  });
}

export function useMarkGigPaidMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: { destinationAccountId: string; incomeAccountId: string; fxRateOverride?: string };
    }) => markGigPaidRequest(id, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: gigQueryKeys.all });
      void queryClient.invalidateQueries({ queryKey: ledgerQueryKeys.netWorth });
      void queryClient.invalidateQueries({ queryKey: ledgerQueryKeys.balances });
      void queryClient.invalidateQueries({ queryKey: ['ledger', 'transactions'] });
    },
  });
}
