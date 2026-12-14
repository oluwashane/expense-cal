import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  acceptBrainSignalRequest,
  dismissBrainSignalRequest,
  fetchBrainState,
  synthesizeBrainRequest,
} from '@/api/brain.api';
import { ledgerQueryKeys } from './ledger.queries';

export const brainQueryKeys = {
  state: ['brain', 'state'] as const,
};

export function useBrainStateQuery() {
  return useQuery({
    queryKey: brainQueryKeys.state,
    queryFn: fetchBrainState,
  });
}

export function useSynthesizeBrainMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: synthesizeBrainRequest,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: brainQueryKeys.state });
    },
  });
}

export function useAcceptBrainSignalMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: acceptBrainSignalRequest,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: brainQueryKeys.state });
      void queryClient.invalidateQueries({ queryKey: ['analytics'] });
      void queryClient.invalidateQueries({ queryKey: ['budgets'] });
      void queryClient.invalidateQueries({ queryKey: ['goals'] });
      void queryClient.invalidateQueries({ queryKey: ledgerQueryKeys.netWorth });
      void queryClient.invalidateQueries({ queryKey: ledgerQueryKeys.balances });
    },
  });
}

export function useDismissBrainSignalMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: dismissBrainSignalRequest,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: brainQueryKeys.state });
      void queryClient.invalidateQueries({ queryKey: ['analytics', 'memory'] });
    },
  });
}
