import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  fetchWorkspaceWidgets,
  removeWorkspaceWidgetRequest,
  resetWorkspaceRequest,
} from '@/api/workspace.api';

export const workspaceQueryKeys = {
  widgets: ['workspace', 'widgets'] as const,
};

export function useWorkspaceWidgetsQuery() {
  return useQuery({
    queryKey: workspaceQueryKeys.widgets,
    queryFn: fetchWorkspaceWidgets,
  });
}

export function useRemoveWorkspaceWidgetMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: removeWorkspaceWidgetRequest,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: workspaceQueryKeys.widgets });
    },
  });
}

export function useResetWorkspaceMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: resetWorkspaceRequest,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: workspaceQueryKeys.widgets });
    },
  });
}
