import { request } from '@/utils/request';

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  baseCurrency: string;
}

export interface AuthTokenResponse {
  accessToken: string;
  refreshToken: string;
  user: UserProfile;
}

export function loginRequest(payload: { email: string; password: string }) {
  return request<AuthTokenResponse>('/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function registerRequest(payload: {
  email: string;
  fullName: string;
  password: string;
  baseCurrency: string;
}) {
  return request<AuthTokenResponse>('/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function fetchCurrentUser() {
  return request<UserProfile>('/auth/me');
}
