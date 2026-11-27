import { refreshAccessToken } from '@/services/auth/refreshAccessToken';
import { useAuthStore } from '@/store/authStore';

/**
 * Restores the session on page load from the HTTP-only refresh cookie.
 * Failure is silent (a visitor who is simply logged out should not see a warning).
 */
export async function bootstrapSession(): Promise<void> {
  try {
    await refreshAccessToken();
  } catch {
    useAuthStore.getState().clear();
  }
}
