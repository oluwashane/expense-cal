import { request } from '@/utils/request';

export interface GoalOpportunityCost {
  goalId: string;
  goalName: string;
  remainingMinor: string;
  monthlyLeakCut50Minor: string;
  monthsSavedAt50PctCut: number;
}

export interface LeakageSummary {
  baseCurrency: string;
  periodDays: number;
  totalInflowMinor: string;
  totalExpenseMinor: string;
  totalLeakageMinor: string;
  untrackedCashGapMinor: string;
  microSpendCount: number;
  microSpendTotalMinor: string;
  leakageShareOfInflowPct: number;
  postGigSpendSpikePct: number;
  goalOpportunityCosts: GoalOpportunityCost[];
}

export interface LeakageReport {
  id: string;
  periodDays: number;
  summary: string;
  findingsJson: string[];
  provider: string;
  createdAt: string;
}

export interface PlannedOperatorAction {
  tool: string;
  summary: string;
  args: Record<string, unknown>;
}

export interface OperatorExecutionReceipt {
  tool: string;
  summary: string;
  status: 'EXECUTED' | 'FAILED';
  recordId?: string;
  detail: string;
}

export interface OperatorCommandResponse {
  conversationId: string;
  mode: 'CONFIRM' | 'AUTONOMOUS';
  provider: string;
  answer: string;
  citations: string[];
  plannedActions: PlannedOperatorAction[];
  receipts: OperatorExecutionReceipt[];
  memoriesLearned: string[];
}

export interface AiConversation {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
}

export interface AiChatMessage {
  id: string;
  role: 'USER' | 'ASSISTANT';
  content: string;
  provider: string | null;
  citationsJson: string[];
  plannedActionsJson: PlannedOperatorAction[];
  receiptsJson: OperatorExecutionReceipt[];
  createdAt: string;
}

export interface AiMemoryRecord {
  id: string;
  category: string;
  fact: string;
  confidence: number;
  createdAt: string;
}

export function fetchLeakageSummary(days = 30) {
  return request<LeakageSummary>(`/analytics/leakage-summary?days=${days}`);
}

export function fetchLeakageReports() {
  return request<LeakageReport[]>('/analytics/reports');
}

export function generateAuditRequest(periodDays = 30) {
  return request<LeakageReport>('/analytics/audit', {
    method: 'POST',
    body: JSON.stringify({ periodDays }),
  });
}

export function operatorCommandRequest(payload: {
  prompt: string;
  executionMode: 'CONFIRM' | 'AUTONOMOUS';
  conversationId?: string;
}) {
  return request<OperatorCommandResponse>('/analytics/operator/command', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function executeOperatorActionsRequest(actions: PlannedOperatorAction[]) {
  return request<OperatorExecutionReceipt[]>('/analytics/operator/execute', {
    method: 'POST',
    body: JSON.stringify({ actions }),
  });
}

export function fetchConversations() {
  return request<AiConversation[]>('/analytics/conversations');
}

export function createConversationRequest(title?: string) {
  return request<AiConversation>('/analytics/conversations', {
    method: 'POST',
    body: JSON.stringify({ title }),
  });
}

export function deleteConversationRequest(id: string) {
  return request<{ success: true }>(`/analytics/conversations/${id}`, {
    method: 'DELETE',
  });
}

export function fetchChatHistory(conversationId?: string) {
  if (!conversationId) {
    return Promise.resolve([] as AiChatMessage[]);
  }
  return request<AiChatMessage[]>(
    `/analytics/chat?conversationId=${encodeURIComponent(conversationId)}`,
  );
}

export function fetchAiMemories() {
  return request<AiMemoryRecord[]>('/analytics/memory');
}

export function forgetAiMemoryRequest(id: string) {
  return request<{ success: true }>(`/analytics/memory/${id}`, {
    method: 'DELETE',
  });
}

export interface AutomationRuleRecord {
  id: string;
  name: string;
  triggerType: string;
  actionType: string;
  configJson: Record<string, unknown>;
  isActive: boolean;
  createdAt: string;
}

export function fetchAutomationRules() {
  return request<AutomationRuleRecord[]>('/analytics/automations');
}

export function deleteAutomationRuleRequest(id: string) {
  return request<{ success: true }>(`/analytics/automations/${id}`, {
    method: 'DELETE',
  });
}

export interface RecurringObligation {
  id: string;
  name: string;
  amountMinor: string;
  currency: string;
  cadence: 'WEEKLY' | 'MONTHLY' | 'QUARTERLY' | 'ANNUAL';
  nextDueDate: string;
  lifeBucket: string;
  status: string;
  lastPaidAt: string | null;
  daysUntilDue: number;
  isOverdue: boolean;
  isDueSoon: boolean;
}

export interface SafeToSpendSummary {
  baseCurrency: string;
  liquidCashMinor: string;
  upcomingObligations30dMinor: string;
  goalReserve30dMinor: string;
  committedMinor: string;
  freeCashMinor: string;
  daysLeftInMonth: number;
  safeToSpendTodayMinor: string;
  avgDailyBurnMinor: string;
  runwayDays: number;
  healthScore: number;
  healthLabel: 'THRIVING' | 'STABLE' | 'WATCH' | 'CRITICAL';
  dailySpendSeries: Array<{ date: string; spendMinor: string }>;
  upcomingObligations: RecurringObligation[];
}

export function fetchSafeToSpend() {
  return request<SafeToSpendSummary>('/analytics/safe-to-spend');
}

export function fetchObligations() {
  return request<RecurringObligation[]>('/analytics/obligations');
}

export function markObligationPaidRequest(id: string) {
  return request<{ obligation: RecurringObligation; transactionId: string }>(
    `/analytics/obligations/${id}/pay`,
    { method: 'POST', body: JSON.stringify({}) },
  );
}

export function deleteObligationRequest(id: string) {
  return request<{ success: true }>(`/analytics/obligations/${id}`, {
    method: 'DELETE',
  });
}
