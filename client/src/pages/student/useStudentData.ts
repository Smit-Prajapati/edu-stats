import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { TableState } from '@/hooks/useTableState';
import { meApi, meKeys } from '@/services/me/meApi';

/*
 * A student's home is built from separate small queries (one per element), so a slow list never holds up the
 * cards and each part shows its own skeleton or error.
 */

export const useStudentSummary = () =>
  useQuery({ queryKey: meKeys.detail('summary'), queryFn: ({ signal }) => meApi.summary(signal) });

export const useStudentLeaderboard = () =>
  useQuery({ queryKey: meKeys.detail('leaderboard'), queryFn: ({ signal }) => meApi.leaderboard(signal) });

export const useStudentAchievements = () =>
  useQuery({ queryKey: meKeys.detail('achievements'), queryFn: ({ signal }) => meApi.achievements(signal) });

/** Tests held but not published yet. Failing quietly: it must never get in the way of the results table below it. */
export const useStudentAwaitingResults = () =>
  useQuery({
    queryKey: meKeys.detail('awaiting-results'),
    queryFn: ({ signal }) => meApi.awaitingResults(signal),
    meta: { silent: true },
  });

export const useStudentRewards =() =>
  useQuery({ queryKey: meKeys.detail('rewards'), queryFn: ({ signal }) => meApi.rewards(signal) });

/** One page of a student's own list. A new page shows the table's skeleton, not the previous page. */
function usePagedList<T>(name: string, table: TableState, load: (params: { page: number; pageSize: number }, signal?: AbortSignal) => Promise<T>) {
  const params = { page: table.page, pageSize: table.pageSize };
  return useQuery({
    queryKey: meKeys.list({ list: name, ...params }),
    queryFn: ({ signal }) => load(params, signal),
  });
}

/** The next few tests, for the home card. Its own query, separate from the full list. */
export const useStudentUpcomingPreview = (limit: number) =>
  useQuery({
    queryKey: meKeys.list({ list: 'upcoming-tests', limit }),
    queryFn: ({ signal }) => meApi.upcomingTests({ limit }, signal),
  });

export const useStudentUpcomingTests = (table: TableState) => usePagedList('upcoming-tests', table, meApi.upcomingTests);
export const useStudentResults = (table: TableState) => usePagedList('results', table, meApi.results);
export const useStudentPointsHistory = (table: TableState) => usePagedList('points-history', table, meApi.pointsHistory);
export const useStudentRedemptions = (table: TableState) => usePagedList('redemptions', table, meApi.redemptions);

/** Spending or getting points back changes the cards, the history, the rewards in stock and the redemption list. */
function useRefreshStudent() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: meKeys.all });
}

export function useRedeemReward() {
  const refresh = useRefreshStudent();
  return useMutation({
    mutationFn: (rewardId: string) => meApi.redeem(rewardId),
    meta: { silent: true }, // the dialog shows the error inline
    onSuccess: refresh,
  });
}

export function useCancelRedemption() {
  const refresh = useRefreshStudent();
  return useMutation({
    mutationFn: (id: string) => meApi.cancelRedemption(id),
    meta: { silent: true },
    onSuccess: refresh,
  });
}
