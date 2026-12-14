import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createConversationRequest,
  deleteAutomationRuleRequest,
  deleteConversationRequest,
  deleteObligationRequest,
  executeOperatorActionsRequest,
  fetchAiMemories,
  fetchAutomationRules,
  fetchChatHistory,
  fetchConversations,
  fetchLeakageReports,
  fetchLeakageSummary,
  fetchObligations,
  fetchSafeToSpend,
  forgetAiMemoryRequest,
  generateAuditRequest,
  markObligationPaidRequest,
  operatorCommandRequest,
} from '@/api/analytics.api';
import { ledgerQueryKeys } from './ledger.queries';

export const analyticsQueryKeys = {
  leakage: (days: number) => ['analytics', 'leakage', { days }] as const,
  reports: ['analytics', 'reports'] as const,
  conversations: ['analytics', 'conversations'] as const,
  chat: (conversationId?: string) => ['analytics', 'chat', { conversationId }] as const,
  memory: ['analytics', 'memory'] as const,
  automations: ['analytics', 'automations'] as const,
  safeToSpend: ['analytics', 'safe-to-spend'] as const,
  obligations: ['analytics', 'obligations'] as const,
};

export function useLeakageSummaryQuery(days = 30) {
  return useQuery({
    queryKey: analyticsQueryKeys.leakage(days),
    queryFn: () => fetchLeakageSummary(days),
  });
}

export function useLeakageReportsQuery() {
  return useQuery({
    queryKey: analyticsQueryKeys.reports,
    queryFn: fetchLeakageReports,
  });
}

export function useGenerateAuditMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: generateAuditRequest,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: analyticsQueryKeys.reports });
    },
  });
}

async function invalidateAllDomainCaches(queryClient: ReturnType<typeof useQueryClient>) {
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: ledgerQueryKeys.netWorth, refetchType: 'all' }),
    queryClient.invalidateQueries({ queryKey: ledgerQueryKeys.balances, refetchType: 'all' }),
    queryClient.invalidateQueries({ queryKey: ['ledger', 'transactions'], refetchType: 'all' }),
    queryClient.invalidateQueries({ queryKey: ['budgets'], refetchType: 'all' }),
    queryClient.invalidateQueries({ queryKey: ['gigs'], refetchType: 'all' }),
    queryClient.invalidateQueries({ queryKey: ['goals'], refetchType: 'all' }),
    queryClient.invalidateQueries({ queryKey: ['analytics'], refetchType: 'all' }),
    queryClient.invalidateQueries({ queryKey: ['brain'], refetchType: 'all' }),
    queryClient.invalidateQueries({ queryKey: ['workspace'], refetchType: 'all' }),
  ]);
}

export function useOperatorCommandMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: ['operator', 'command'],
    mutationFn: operatorCommandRequest,
    onSuccess: async () => {
      await invalidateAllDomainCaches(queryClient);
    },
  });
}

export function useExecuteOperatorActionsMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: ['operator', 'execute'],
    mutationFn: executeOperatorActionsRequest,
    onSuccess: async () => {
      await invalidateAllDomainCaches(queryClient);
    },
  });
}

export function useConversationsQuery() {
  return useQuery({
    queryKey: analyticsQueryKeys.conversations,
    queryFn: fetchConversations,
  });
}

export function useCreateConversationMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createConversationRequest,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: analyticsQueryKeys.conversations });
    },
  });
}

export function useDeleteConversationMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteConversationRequest,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: analyticsQueryKeys.conversations });
      void queryClient.invalidateQueries({ queryKey: ['analytics', 'chat'] });
    },
  });
}

export function useChatHistoryQuery(conversationId?: string) {
  return useQuery({
    queryKey: analyticsQueryKeys.chat(conversationId),
    queryFn: () => fetchChatHistory(conversationId),
  });
}

export function useAiMemoriesQuery() {
  return useQuery({
    queryKey: analyticsQueryKeys.memory,
    queryFn: fetchAiMemories,
  });
}

export function useForgetMemoryMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: forgetAiMemoryRequest,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: analyticsQueryKeys.memory });
    },
  });
}

export function useAutomationRulesQuery() {
  return useQuery({
    queryKey: analyticsQueryKeys.automations,
    queryFn: fetchAutomationRules,
  });
}

export function useDeleteAutomationRuleMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteAutomationRuleRequest,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: analyticsQueryKeys.automations });
    },
  });
}

export function useSafeToSpendQuery() {
  return useQuery({
    queryKey: analyticsQueryKeys.safeToSpend,
    queryFn: fetchSafeToSpend,
  });
}

export function useObligationsQuery() {
  return useQuery({
    queryKey: analyticsQueryKeys.obligations,
    queryFn: fetchObligations,
  });
}

export function useMarkObligationPaidMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: markObligationPaidRequest,
    onSuccess: async () => {
      await invalidateAllDomainCaches(queryClient);
    },
  });
}

export function useDeleteObligationMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteObligationRequest,
    onSuccess: async () => {
      await invalidateAllDomainCaches(queryClient);
    },
  });
}
