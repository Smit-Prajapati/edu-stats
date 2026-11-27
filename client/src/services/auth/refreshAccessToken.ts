import { useAuthStore } from '@/store/authStore';
import { authApi } from './authApi';

let inflight: Promise<string> | null = null;

/**
 * Single-flight refresh: any number of concurrent callers share ONE refresh request, so a
 * burst of expired-token responses can never race on refresh-token rotation.
 */
export function refreshAccessToken(): Promise<string> {
  inflight ??= authApi
    .refresh()
    .then(({ user, accessToken }) => {
      useAuthStore.getState().setSession(user, accessToken);
      return accessToken;
    })
    .finally(() => {
      inflight = null;
    });
  return inflight;
}
