import { useMutation } from '@tanstack/react-query';
import { authApi } from '@/services/auth/authApi';
import { sessionManager } from '@/services/session/sessionManager';

/** Revokes the session on the server, then always clears client state (even if the call fails). */
export function useLogout() {
  return useMutation({
    mutationFn: () => authApi.logout(),
    meta: { silent: true },
    onSettled: () => sessionManager.end('logout'),
  });
}
