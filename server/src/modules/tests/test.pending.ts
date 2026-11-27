import { startOfDay } from '../../common/utils/dates';

/**
 * What the Tests list calls a status. Only `draft` and `published` are stored; `pending` ("marks pending") is a
 * DISPLAY state: a draft whose date has already passed, so its marks are overdue. Nothing is auto-published or deleted.
 *
 * - draft      = draft, dated today or later
 * - pending    = draft, dated before today
 * - published  = published
 */
export const TEST_FILTER_STATUSES = ['draft', 'pending', 'published'] as const;
export type TestFilterStatus = (typeof TEST_FILTER_STATUSES)[number];

/** True for a draft test whose date is before today (UTC), the one rule behind the badge, the filter and the counts. */
export function isMarksPending(test: { status: string; date: Date | string }, now: Date): boolean {
  return test.status === 'draft' && new Date(test.date).getTime() < startOfDay(now).getTime();
}

/** The Mongo clause for one chosen status; it agrees exactly with `isMarksPending`. */
function clauseFor(status: TestFilterStatus, today: Date) {
  switch (status) {
    case 'draft':
      return { status: 'draft', date: { $gte: today } };
    case 'pending':
      return { status: 'draft', date: { $lt: today } };
    case 'published':
      return { status: 'published' };
  }
}

/**
 * Narrows a list filter to the chosen statuses (any of them). It goes in `$and`, so it never clashes with the
 * `$or` a teacher's visibility rule already uses. No statuses = no restriction.
 */
export function withStatusFilter<F extends object>(base: F, statuses: readonly TestFilterStatus[] | undefined, now: Date) {
  if (!statuses?.length) return base;
  const today = startOfDay(now);
  return { ...base, $and: [{ $or: statuses.map((s) => clauseFor(s, today)) }] };
}

/** Drafts whose date has passed: what "tests waiting for marks" counts. */
export function marksPendingFilter(now: Date) {
  return { status: 'draft' as const, date: { $lt: startOfDay(now) } };
}
