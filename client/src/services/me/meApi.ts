import { apiClient } from '@/services/api/apiClient';
import { createQueryKeys } from '@/services/api/queryKeys';
import type {
  AwaitingTest,
  Paginated,
  PointTransaction,
  Redemption,
  StudentAchievement,
  StudentBoardRow,
  StudentResult,
  StudentReward,
  StudentSummary,
  UpcomingTest,
} from '@/types/domain';

interface Envelope<T> {
  data: T;
}

export const meKeys = createQueryKeys('me');

export interface PageParams {
  page: number;
  pageSize: number;
}

/**
 * A student's own home. One small endpoint per element, so cards, leaderboard, history and rewards load,
 * cache and fail on their own. The student is always the signed-in user: nothing here takes a student id.
 */
export const meApi = {
  async summary(signal?: AbortSignal): Promise<StudentSummary> {
    const res = await apiClient.get<Envelope<StudentSummary>>('/me/summary', { signal });
    return res.data.data;
  },
  async leaderboard(signal?: AbortSignal): Promise<StudentBoardRow[]> {
    const res = await apiClient.get<Envelope<StudentBoardRow[]>>('/me/leaderboard', { signal });
    return res.data.data;
  },
  async achievements(signal?: AbortSignal): Promise<StudentAchievement[]> {
    const res = await apiClient.get<Envelope<StudentAchievement[]>>('/me/achievements', { signal });
    return res.data.data;
  },
  async pointsHistory(params: PageParams, signal?: AbortSignal): Promise<Paginated<PointTransaction>> {
    const res = await apiClient.get<Paginated<PointTransaction>>('/me/points-history', { params, signal });
    return res.data;
  },
  async results(params: PageParams, signal?: AbortSignal): Promise<Paginated<StudentResult>> {
    const res = await apiClient.get<Paginated<StudentResult>>('/me/results', { params, signal });
    return res.data;
  },
  /** Tests coming up for the student's class. `limit` gives just the next few (the home card). */
  async upcomingTests(params: { page?: number; pageSize?: number; limit?: number }, signal?: AbortSignal): Promise<Paginated<UpcomingTest>> {
    const res = await apiClient.get<Paginated<UpcomingTest>>('/me/upcoming-tests', { params, signal });
    return res.data;
  },
  /** Tests already held (last 30 days) whose results are not published yet. Its own element of the Results page. */
  async awaitingResults(signal?: AbortSignal): Promise<AwaitingTest[]> {
    const res = await apiClient.get<Envelope<AwaitingTest[]>>('/me/awaiting-results', { signal });
    return res.data.data;
  },
  async rewards(signal?: AbortSignal): Promise<StudentReward[]> {
    const res = await apiClient.get<Envelope<StudentReward[]>>('/me/rewards', { signal });
    return res.data.data;
  },
  async redemptions(params: PageParams, signal?: AbortSignal): Promise<Paginated<Redemption>> {
    const res = await apiClient.get<Paginated<Redemption>>('/me/redemptions', { params, signal });
    return res.data;
  },
  async redeem(rewardId: string): Promise<Redemption> {
    const res = await apiClient.post<Envelope<Redemption>>(`/me/rewards/${rewardId}/redeem`);
    return res.data.data;
  },
  async cancelRedemption(id: string): Promise<Redemption> {
    const res = await apiClient.post<Envelope<Redemption>>(`/me/redemptions/${id}/cancel`);
    return res.data.data;
  },
};
