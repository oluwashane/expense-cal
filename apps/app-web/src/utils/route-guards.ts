import { redirect } from '@tanstack/react-router';
import { getAccessToken } from './request';

export function requireAuthenticated(currentHref?: string): void {
  if (!getAccessToken()) {
    throw redirect({
      to: '/sign-in',
      search: currentHref ? { redirect: currentHref } : {},
    });
  }
}

export function redirectIfAuthenticated(): void {
  if (getAccessToken()) {
    throw redirect({ to: '/dashboard' });
  }
}
