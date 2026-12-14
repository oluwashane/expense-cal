import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  approveDraftRequest,
  captureReceiptRequest,
  captureTextRequest,
  fetchAiProvider,
  fetchReviewInbox,
  rejectDraftRequest,
} from '@/api/ai.api';
import { ledgerQueryKeys } from './ledger.queries';

export const aiQueryKeys = {
  provider: ['ai', 'provider'] as const,
  inbox: ['ai', 'inbox'] as const,
};

export function useAiProviderQuery() {
  return useQuery({
    queryKey: aiQueryKeys.provider,
    queryFn: fetchAiProvider,
  });
}

export function useReviewInboxQuery() {
  return useQuery({
    queryKey: aiQueryKeys.inbox,
    queryFn: fetchReviewInbox,
  });
}

export function useCaptureTextMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: captureTextRequest,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: aiQueryKeys.inbox });
    },
  });
}

export function useCaptureReceiptMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: captureReceiptRequest,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: aiQueryKeys.inbox });
    },
  });
}

export function useApproveDraftMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: approveDraftRequest,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: aiQueryKeys.inbox });
      void queryClient.invalidateQueries({ queryKey: ledgerQueryKeys.netWorth });
      void queryClient.invalidateQueries({ queryKey: ledgerQueryKeys.balances });
      void queryClient.invalidateQueries({ queryKey: ['ledger', 'transactions'] });
      void queryClient.invalidateQueries({ queryKey: ['budgets'] });
      void queryClient.invalidateQueries({ queryKey: ['goals'] });
    },
  });
}

export function useRejectDraftMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: rejectDraftRequest,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: aiQueryKeys.inbox });
    },
  });
}
