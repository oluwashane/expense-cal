import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createBudgetRequest,
  deactivateBudgetRequest,
  fetchBudgets,
} from '@/api/budgets.api';

export const budgetQueryKeys = {
  all: ['budgets'] as const,
};

export function useBudgetsQuery() {
  return useQuery({
    queryKey: budgetQueryKeys.all,
    queryFn: fetchBudgets,
  });
}

export function useCreateBudgetMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createBudgetRequest,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: budgetQueryKeys.all });
    },
  });
}

export function useDeactivateBudgetMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deactivateBudgetRequest,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: budgetQueryKeys.all });
    },
  });
}
