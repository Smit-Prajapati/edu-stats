import { apiClient } from '@/services/api/apiClient';
import { createQueryKeys } from '@/services/api/queryKeys';
import type {
  AchievementInfo,
  AwardableStudent,
  Leaderboard,
  LeaderboardBoard,
  LeaderboardPeriod,
  PointSettings,
  StudentPoints,
} from '@/types/domain';

interface Envelope<T> {
  data: T;
}

export const pointsKeys = createQueryKeys('points');

export interface AwardInput {
  studentUserId: string;
  points: number;
  reason: string;
}

/** Points, leaderboards and achievements. Pure HTTP: reads take TanStack Query's AbortSignal. */
export const pointsApi = {
  async settings(signal?: AbortSignal): Promise<PointSettings> {
    const res = await apiClient.get<Envelope<PointSettings>>('/points/settings', { signal });
    return res.data.data;
  },
  async saveSettings(input: PointSettings): Promise<PointSettings> {
    const res = await apiClient.put<Envelope<PointSettings>>('/points/settings', input);
    return res.data.data;
  },

  /** Top 10 only; the server never returns a bottom ranking. `classIds` is comma-separated, omitted = every class. */
  async leaderboard(
    params: { board: LeaderboardBoard; period: LeaderboardPeriod; classIds?: string },
    signal?: AbortSignal,
  ): Promise<Leaderboard> {
    const res = await apiClient.get<Leaderboard>('/points/leaderboard', { params, signal });
    return res.data;
  },

  async awardableStudents(signal?: AbortSignal): Promise<AwardableStudent[]> {
    const res = await apiClient.get<Envelope<AwardableStudent[]>>('/points/students', { signal });
    return res.data.data;
  },
  async award(input: AwardInput): Promise<{ totalPoints: number }> {
    const res = await apiClient.post<Envelope<{ totalPoints: number }>>('/points/award', input);
    return res.data.data;
  },

  async studentPoints(id: string, signal?: AbortSignal): Promise<StudentPoints> {
    const res = await apiClient.get<Envelope<StudentPoints>>(`/points/students/${id}`, { signal });
    return res.data.data;
  },

  async achievements(signal?: AbortSignal): Promise<AchievementInfo[]> {
    const res = await apiClient.get<Envelope<AchievementInfo[]>>('/points/achievements', { signal });
    return res.data.data;
  },
};
