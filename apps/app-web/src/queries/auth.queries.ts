import { useMutation, useQuery } from '@tanstack/react-query';
import { fetchCurrentUser, loginRequest, registerRequest } from '@/api/auth.api';

export const authQueryKeys = {
  me: ['auth', 'me'] as const,
};

export function useCurrentUserQuery() {
  return useQuery({
    queryKey: authQueryKeys.me,
    queryFn: fetchCurrentUser,
  });
}

export function useLoginMutation() {
  return useMutation({
    mutationFn: loginRequest,
  });
}

export function useRegisterMutation() {
  return useMutation({
    mutationFn: registerRequest,
  });
}
