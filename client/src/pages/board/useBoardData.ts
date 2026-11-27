import { useQuery } from '@tanstack/react-query';
import { boardApi, boardKeys } from '@/services/board/boardApi';

/**
 * How often the board re-reads on its own. Rare on purpose: the Refresh button on the screen is the quick way to see a
 * new result, so these only keep an unattended board from going stale. A slide refreshes while it is on screen.
 */
const SLIDE_REFRESH_MS = 2 * 60 * 60_000;
const CONFIG_REFRESH_MS = 3 * 60 * 60_000;
/** While the connection is down, try again quickly: nobody is there to press Retry. */
const RETRY_WHILE_DOWN_MS = 15_000;

/** Slides show their own "Reconnecting…" state, so a failed refresh never raises a toast. */
const quiet = { meta: { silent: true } } as const;

const live = {
  ...quiet,
  staleTime: SLIDE_REFRESH_MS / 2,
  refetchInterval: SLIDE_REFRESH_MS,
  refetchIntervalInBackground: true,
} as const;

/** The board's own setup (name, classes, how it rotates). Picks up changes the principal makes. */
export function useBoardConfig() {
  return useQuery({
    queryKey: boardKeys.detail('config'),
    queryFn: ({ signal }) => boardApi.config(signal),
    ...quiet,
    refetchIntervalInBackground: true,
    refetchInterval: (query) => (query.state.status === 'error' ? RETRY_WHILE_DOWN_MS : CONFIG_REFRESH_MS),
  });
}

/** Top 10 of one class, or of all the board's classes together (no `classId`). Its own query per slide. */
export function useBoardLeaderboard(classId?: string, subjectId?: string) {
  return useQuery({
    queryKey: boardKeys.list({ slide: 'leaderboard', classId: classId ?? 'all', subjectId: subjectId ?? 'all' }),
    queryFn: ({ signal }) => boardApi.leaderboard(classId, subjectId, signal),
    ...live,
  });
}

export function useBoardImproved() {
  return useQuery({
    queryKey: boardKeys.list({ slide: 'improved' }),
    queryFn: ({ signal }) => boardApi.improved(signal),
    ...live,
  });
}

/** Who the board covers changes rarely, so this list is cached longer than the slides' points. */
const ROSTER_REFRESH_MS = 3 * 60 * 60_000;

/**
 * The "Everyone" slide's students. The page reads it too (how many students decide how long that slide stays), so it is
 * the one slide query that is not lazy; it is small and cached for a few minutes.
 */
export function useBoardStudents() {
  return useQuery({
    queryKey: boardKeys.list({ slide: 'students' }),
    queryFn: ({ signal }) => boardApi.students(signal),
    ...quiet,
    staleTime: ROSTER_REFRESH_MS / 2,
    refetchInterval: ROSTER_REFRESH_MS,
    refetchIntervalInBackground: true,
  });
}

/**
 * The subjects that get a slide. Like the student list, the page reads it to build the slide list, so it is not lazy;
 * the subjects with points change only when a result is published, so it is cached for a long time.
 */
export function useBoardSubjects() {
  return useQuery({
    queryKey: boardKeys.list({ slide: 'subjects' }),
    queryFn: ({ signal }) => boardApi.subjects(signal),
    ...quiet,
    staleTime: SLIDE_REFRESH_MS / 2,
    refetchInterval: SLIDE_REFRESH_MS,
    refetchIntervalInBackground: true,
  });
}

export function useBoardAchievements() {
  return useQuery({
    queryKey: boardKeys.list({ slide: 'achievements' }),
    queryFn: ({ signal }) => boardApi.achievements(signal),
    ...live,
  });
}
