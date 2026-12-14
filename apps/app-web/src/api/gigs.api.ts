import type { GigStatus } from '@expense-cal/shared';
import { request } from '@/utils/request';

export interface GigSplitRule {
  targetAccountId: string;
  label: string;
  percentage: number;
}

export interface GigRecord {
  id: string;
  clientName: string;
  projectName: string;
  expectedAmountMinor: string;
  receivedAmountMinor: string;
  currency: string;
  status: GigStatus;
  dueDate: string | null;
  paidAt: string | null;
  splitRules: GigSplitRule[];
}

export function fetchGigs() {
  return request<GigRecord[]>('/gigs');
}

export function createGigRequest(payload: {
  clientName: string;
  projectName: string;
  expectedAmount: string;
  currency: string;
  dueDate?: string;
  splitRules?: GigSplitRule[];
}) {
  return request<GigRecord>('/gigs', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function markGigPaidRequest(
  id: string,
  payload: {
    destinationAccountId: string;
    incomeAccountId: string;
    fxRateOverride?: string;
  },
) {
  return request<{ gig: GigRecord }>(`/gigs/${id}/mark-paid`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}
