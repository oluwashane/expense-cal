import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  contributeGoalRequest,
  createGoalRequest,
  fetchGoals,
} from '@/api/goals.api';
import { ledgerQueryKeys } from './ledger.queries';

export const goalQueryKeys = {
  all: ['goals'] as const,
};

export function useGoalsQuery() {
  return useQuery({
    queryKey: goalQueryKeys.all,
    queryFn: fetchGoals,
  });
}

export function useCreateGoalMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createGoalRequest,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: goalQueryKeys.all });
    },
  });
}

export function useContributeGoalMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: { sourceAccountId: string; amount: string; memo?: string };
    }) => contributeGoalRequest(id, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: goalQueryKeys.all });
      void queryClient.invalidateQueries({ queryKey: ledgerQueryKeys.netWorth });
      void queryClient.invalidateQueries({ queryKey: ledgerQueryKeys.balances });
      void queryClient.invalidateQueries({ queryKey: ['ledger', 'transactions'] });
    },
  });
}
