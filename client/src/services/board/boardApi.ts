import { apiClient } from '@/services/api/apiClient';
import { createQueryKeys } from '@/services/api/queryKeys';
import type { BoardAchievement, BoardConfig, BoardRow, BoardStudent, BoardSubject } from '@/types/domain';

interface Envelope<T> {
  data: T;
}

export const boardKeys = createQueryKeys('board');

/**
 * What the smartboard screen reads: one small endpoint per slide, so each loads, caches and fails on its own.
 * The server limits every answer to the signed-in board's own classes.
 */
export const boardApi = {
  async config(signal?: AbortSignal): Promise<BoardConfig> {
    const res = await apiClient.get<Envelope<BoardConfig>>('/board/config', { signal });
    return res.data.data;
  },
  /** Top 10 of one class, or of all the board's classes together when `classId` is left out; one subject when `subjectId` is given. */
  async leaderboard(classId: string | undefined, subjectId: string | undefined, signal?: AbortSignal): Promise<BoardRow[]> {
    const res = await apiClient.get<Envelope<BoardRow[]>>('/board/leaderboard', { params: { classId, subjectId }, signal });
    return res.data.data;
  },
  /** The subjects that have points on this board: one slide each. */
  async subjects(signal?: AbortSignal): Promise<BoardSubject[]> {
    const res = await apiClient.get<Envelope<BoardSubject[]>>('/board/subjects', { signal });
    return res.data.data;
  },
  async improved(signal?: AbortSignal): Promise<BoardRow[]> {
    const res = await apiClient.get<Envelope<BoardRow[]>>('/board/improved', { signal });
    return res.data.data;
  },
  /** Every student of the board's classes: name, class and photo only. Never a ranking. */
  async students(signal?: AbortSignal): Promise<BoardStudent[]> {
    const res = await apiClient.get<Envelope<BoardStudent[]>>('/board/students', { signal });
    return res.data.data;
  },
  async achievements(signal?: AbortSignal): Promise<BoardAchievement[]> {
    const res = await apiClient.get<Envelope<BoardAchievement[]>>('/board/achievements', { signal });
    return res.data.data;
  },
};
