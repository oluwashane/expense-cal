import type { IngestionChannel, IngestionStatus, LifeBucket } from '@expense-cal/shared';
import { request } from '@/utils/request';

export interface ProposedLedgerFlow {
  description: string;
  amount: string;
  currency: string;
  debitAccountId: string;
  debitAccountName: string;
  creditAccountId: string;
  creditAccountName: string;
  lifeBucket: LifeBucket | null;
  confidence: number;
  rationale: string;
}

export interface IngestionDraft {
  id: string;
  channel: IngestionChannel;
  status: IngestionStatus;
  rawInput: string;
  provider: string;
  confidence: number;
  proposedFlows: ProposedLedgerFlow[];
  postedTransactionIds: string[];
  createdAt: string;
}

export function fetchAiProvider() {
  return request<{ activeProvider: string }>('/ai/provider');
}

export function fetchReviewInbox() {
  return request<IngestionDraft[]>('/ai/inbox');
}

export function captureTextRequest(payload: { text: string; channel?: IngestionChannel }) {
  return request<IngestionDraft>('/ai/capture/text', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function captureReceiptRequest(payload: {
  imageBase64: string;
  mimeType: string;
  hint?: string;
}) {
  return request<IngestionDraft>('/ai/capture/receipt', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function captureCsvRequest(payload: { csvText: string; fileName?: string }) {
  return request<{ draft: IngestionDraft; parsedRows: number; skippedRows: number }>(
    '/ai/capture/csv',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
  );
}

export function approveDraftRequest(id: string) {
  return request<IngestionDraft>(`/ai/inbox/${id}/approve`, { method: 'POST' });
}

export function rejectDraftRequest(id: string) {
  return request<IngestionDraft>(`/ai/inbox/${id}/reject`, { method: 'POST' });
}

export function transcribeAudioRequest(payload: { audioBase64: string; mimeType: string }) {
  return request<{ transcript: string; provider: string }>('/ai/transcribe', {
    method: 'POST',
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(25_000),
  });
}

export function speakTextRequest(text: string) {
  return request<{ audioBase64: string; mimeType: string; locale: string; provider: string }>(
    '/ai/speak',
    {
      method: 'POST',
      body: JSON.stringify({ text }),
    },
  );
}
