import type { WorkspaceWidgetType } from '@expense-cal/shared';
import { request } from '@/utils/request';

export interface WorkspaceWidgetRecord {
  id: string;
  widgetType: WorkspaceWidgetType;
  title: string;
  colSpan: number;
  position: number;
  configJson: Record<string, unknown>;
}

export function fetchWorkspaceWidgets() {
  return request<WorkspaceWidgetRecord[]>('/workspace/widgets');
}

export function removeWorkspaceWidgetRequest(id: string) {
  return request<{ success: true }>(`/workspace/widgets/${id}`, { method: 'DELETE' });
}

export function resetWorkspaceRequest() {
  return request<{ success: true }>('/workspace/reset', { method: 'POST' });
}
