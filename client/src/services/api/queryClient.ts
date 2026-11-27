import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query';
import { notificationService } from '@/services/notifications/notificationService';
import { navBadgeKeys } from '@/services/navBadges/navBadgesKeys';
import { ApiError, normalizeError } from './apiError';

declare module '@tanstack/react-query' {
  interface Register {
    queryMeta: { /** Component shows the error itself (inline form error, error panel). */ silent?: boolean };
    mutationMeta: { silent?: boolean };
  }
}

/**
 * Global error funnel. Components still receive `error` and render their own error UI;
 * this only decides whether to raise a (deduplicated) toast.
 */
export const queryClient = new QueryClient({
  queryCache: new QueryCache({
    onError: (error, query) => {
      // A failed background refetch keeps showing cached data: do not nag the user.
      if (query.state.data !== undefined) return;
      if (query.meta?.silent) return;
      notificationService.error(normalizeError(error));
    },
  }),
  mutationCache: new MutationCache({
    // Anything saved can change what is waiting in the menu (a test published, a request decided): check again.
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: navBadgeKeys.all }),
    onError: (error, _vars, _ctx, mutation) => {
      if (mutation.meta?.silent) return;
      notificationService.error(normalizeError(error));
    },
  }),
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      gcTime: 5 * 60_000,
      retry: (failureCount, error) => {
        const status = error instanceof ApiError ? error.status : undefined;
        // Never retry client errors (auth, validation, permissions, not found).
        if (status !== undefined && status < 500) return false;
        return failureCount < 2;
      },
    },
    mutations: { retry: false },
  },
});
