import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  fetchAccountBalances,
  fetchFxRates,
  fetchLedgerTransactions,
  fetchNetWorth,
  quickPostLedgerFlow,
  reconcileCashWalletRequest,
  recordFxRateRequest,
} from '@/api/ledger.api';

export const ledgerQueryKeys = {
  netWorth: ['ledger', 'net-worth'] as const,
  balances: ['accounts', 'balances'] as const,
  transactions: (limit: number) => ['ledger', 'transactions', { limit }] as const,
  fxRates: ['fx', 'rates'] as const,
};

export function useNetWorthQuery() {
  return useQuery({
    queryKey: ledgerQueryKeys.netWorth,
    queryFn: fetchNetWorth,
  });
}

export function useAccountBalancesQuery() {
  return useQuery({
    queryKey: ledgerQueryKeys.balances,
    queryFn: fetchAccountBalances,
  });
}

export function useLedgerTransactionsQuery(limit = 30) {
  return useQuery({
    queryKey: ledgerQueryKeys.transactions(limit),
    queryFn: () => fetchLedgerTransactions(limit),
  });
}

export function useQuickPostMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: quickPostLedgerFlow,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ledgerQueryKeys.netWorth });
      void queryClient.invalidateQueries({ queryKey: ledgerQueryKeys.balances });
      void queryClient.invalidateQueries({ queryKey: ['ledger', 'transactions'] });
      void queryClient.invalidateQueries({ queryKey: ['budgets'] });
    },
  });
}

export function useReconcileCashMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: reconcileCashWalletRequest,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ledgerQueryKeys.netWorth });
      void queryClient.invalidateQueries({ queryKey: ledgerQueryKeys.balances });
      void queryClient.invalidateQueries({ queryKey: ['ledger', 'transactions'] });
      void queryClient.invalidateQueries({ queryKey: ['budgets'] });
    },
  });
}

export function useFxRatesQuery() {
  return useQuery({
    queryKey: ledgerQueryKeys.fxRates,
    queryFn: fetchFxRates,
  });
}

export function useRecordFxRateMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: recordFxRateRequest,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ledgerQueryKeys.fxRates });
      void queryClient.invalidateQueries({ queryKey: ledgerQueryKeys.netWorth });
      void queryClient.invalidateQueries({ queryKey: ledgerQueryKeys.balances });
      void queryClient.invalidateQueries({ queryKey: ['analytics'] });
    },
  });
}
