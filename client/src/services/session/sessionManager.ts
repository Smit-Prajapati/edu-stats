import { queryClient } from '@/services/api/queryClient';
import { notificationService } from '@/services/notifications/notificationService';
import { useAuthStore } from '@/store/authStore';
import type { AuthUser } from '@/types/auth';

type Navigator = (path: string) => void;

let navigate: Navigator | null = null;
let ended = false;
const resetters = new Set<() => void>();

/**
 * Owns the session lifecycle on the client. The server stays the authority on validity;
 * this makes sure the client never keeps acting on a session the server rejected.
 */
export const sessionManager = {
  /** The router registers itself so this module does not import UI code. */
  registerNavigator(fn: Navigator) {
    navigate = fn;
  },

  /** Stores holding user-specific data register a reset here; it runs on every session end. */
  onSessionEnd(reset: () => void) {
    resetters.add(reset);
    return () => resetters.delete(reset);
  },

  start(user: AuthUser, accessToken: string) {
    ended = false;
    useAuthStore.getState().setSession(user, accessToken);
  },

  /** Idempotent: many parallel failing requests end the session (and notify) only once. */
  end(reason: 'expired' | 'logout') {
    if (ended) return;
    ended = true;

    void queryClient.cancelQueries();
    useAuthStore.getState().clear();
    resetters.forEach((reset) => reset());
    queryClient.clear();

    if (reason === 'expired') {
      notificationService.show('warning', 'Your session has expired. Please sign in again.', 'session-expired');
    }
    navigate?.('/login');
  },
};
