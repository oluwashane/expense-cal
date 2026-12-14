import type { BudgetAlertState, BudgetPeriod, LifeBucket } from '@expense-cal/shared';
import { request } from '@/utils/request';

export interface BudgetStatus {
  id: string;
  name: string;
  lifeBucket: LifeBucket | null;
  accountId: string | null;
  period: BudgetPeriod;
  currency: string;
  rolloverEnabled: boolean;
  limitMinor: string;
  spentMinor: string;
  remainingMinor: string;
  percentUsed: number;
  projectedPeriodEndMinor: string;
  alertState: BudgetAlertState;
}

export function fetchBudgets() {
  return request<BudgetStatus[]>('/budgets');
}

export function createBudgetRequest(payload: {
  name: string;
  lifeBucket?: LifeBucket;
  accountId?: string;
  limitAmount: string;
  currency: string;
  rolloverEnabled?: boolean;
}) {
  return request<BudgetStatus>('/budgets', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function deactivateBudgetRequest(id: string) {
  return request<{ success: true }>(`/budgets/${id}`, {
    method: 'DELETE',
  });
}
