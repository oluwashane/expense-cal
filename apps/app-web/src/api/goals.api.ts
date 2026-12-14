import type { GoalPriority } from '@expense-cal/shared';
import { request } from '@/utils/request';

export interface GoalProgress {
  id: string;
  name: string;
  accountId: string;
  accountName: string;
  currency: string;
  priority: GoalPriority;
  targetDate: string | null;
  targetAmountMinor: string;
  currentAmountMinor: string;
  remainingMinor: string;
  percentComplete: number;
  requiredMonthlyMinor: string | null;
}

export function fetchGoals() {
  return request<GoalProgress[]>('/goals');
}

export function createGoalRequest(payload: {
  name: string;
  accountId: string;
  targetAmount: string;
  targetDate?: string;
  priority?: GoalPriority;
}) {
  return request<GoalProgress>('/goals', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function contributeGoalRequest(
  id: string,
  payload: {
    sourceAccountId: string;
    amount: string;
    memo?: string;
  },
) {
  return request(`/goals/${id}/contribute`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}
