import { startOfDay } from '../../common/utils/dates';

/** The most a student is ever shown about their own standing: nobody sees a rank below the 10th place. */
export const MAX_VISIBLE_RANK = 10;

/**
 * A student's own rank, or null when it should not be shown. A rank is only shown when it is in the top 10 AND in
 * the top half of those ranked, and never in a group of fewer than 3: nobody is ever told they are near the bottom.
 */
export function visibleRank(rank: number | null, ranked: number): number | null {
  if (rank === null || ranked < 3) return null;
  return rank <= MAX_VISIBLE_RANK && rank <= Math.ceil(ranked / 2) ? rank : null;
}

/** Test dates are whole days, so "today" still counts as upcoming (shared with the "marks pending" rule). */
export { startOfDay };

/** How far back a student is shown a test whose results are not published yet. Older ones are most likely stale. */
export const AWAITING_RESULTS_DAYS = 30;

/**
 * Which tests a student may see as "awaiting results": their own current class and year, not published yet, dated
 * before today but not more than 30 days ago. Today is excluded (it is still upcoming); old drafts are probably
 * postponed or dropped tests, so they stay quiet instead of looking like missed results.
 */
export function awaitingResultsFilter<Id>(scope: { schoolId: string; yearId: Id; classId: Id }, now: Date) {
  const today = startOfDay(now);
  const from = new Date(today.getTime() - AWAITING_RESULTS_DAYS * 24 * 60 * 60 * 1000);
  return {
    schoolId: scope.schoolId,
    academicYearId: scope.yearId,
    classId: scope.classId,
    status: 'draft' as const,
    date: { $gte: from, $lt: today },
  };
}

/**
 * Which tests a student may see as "upcoming": every test the teacher has added for their own current class and
 * year that is not published yet (so there are never any results behind it) and is dated today or later.
 */
export function upcomingTestFilter<Id>(scope: { schoolId: string; yearId: Id; classId: Id }, now: Date) {
  return {
    schoolId: scope.schoolId,
    academicYearId: scope.yearId,
    classId: scope.classId,
    status: 'draft' as const,
    date: { $gte: startOfDay(now) },
  };
}

/**
 * Ranks every student of a class for the class list a student sees: most points first, equal points share a rank and
 * the next rank skips (1, 1, 3), students with the same points are ordered by name. Students with no points are in
 * the list too (they share the last rank); nobody is left out.
 */
export function rankClass<T extends { name: string; points: number }>(rows: readonly T[]): (T & { rank: number })[] {
  const collator = new Intl.Collator('en', { sensitivity: 'base', numeric: true });
  const sorted = [...rows].sort((a, b) => b.points - a.points || collator.compare(a.name, b.name));
  let lastPoints: number | null = null;
  let lastRank = 0;
  return sorted.map((row, index) => {
    const rank = row.points === lastPoints ? lastRank : index + 1;
    lastPoints = row.points;
    lastRank = rank;
    return { ...row, rank };
  });
}
