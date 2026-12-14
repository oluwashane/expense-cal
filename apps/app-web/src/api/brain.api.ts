import type {
  BrainSignalSeverity,
  BrainSignalStatus,
  BrainSignalType,
} from '@expense-cal/shared';
import type { PlannedOperatorAction } from './analytics.api';
import { request } from '@/utils/request';

export interface BrainProfile {
  id: string;
  baselineDailyBurnMinor: string;
  averageInflowMinor: string;
  postGigSpikePct: number;
  cashReconcileHours: number;
  signalsAccepted: number;
  signalsDismissed: number;
  lastSynthesizedAt: string | null;
}

export interface BrainSignal {
  id: string;
  signalType: BrainSignalType;
  severity: BrainSignalSeverity;
  title: string;
  explanation: string;
  evidenceJson: string[];
  suggestedActionsJson: PlannedOperatorAction[];
  criticVerified: boolean;
  status: BrainSignalStatus;
  createdAt: string;
}

export interface BrainStateResponse {
  profile: BrainProfile;
  signals: BrainSignal[];
}

export function fetchBrainState() {
  return request<BrainStateResponse>('/brain/state');
}

export function synthesizeBrainRequest() {
  return request<BrainStateResponse>('/brain/synthesize', { method: 'POST' });
}

export function acceptBrainSignalRequest(id: string) {
  return request(`/brain/signals/${id}/accept`, { method: 'POST' });
}

export function dismissBrainSignalRequest(id: string) {
  return request(`/brain/signals/${id}/dismiss`, { method: 'POST' });
}
