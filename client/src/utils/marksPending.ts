/**
 * "Marks pending" is a DISPLAY state, not a stored one: a draft test whose date is before today (UTC, like the stored
 * test dates and the server's list filter). Nothing is published or deleted automatically.
 */
export function isMarksPending(test: { status: string; date: string }, now: Date = new Date()): boolean {
  if (test.status !== 'draft') return false;
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return new Date(test.date).getTime() < today;
}

export type TestDisplayStatus = 'draft' | 'pending' | 'published';

/** What the Tests list and the test page show for a test: Draft, Marks pending (overdue draft) or Published. */
export function displayStatus(test: { status: string; date: string }, now: Date = new Date()): TestDisplayStatus {
  if (test.status === 'published') return 'published';
  return isMarksPending(test, now) ? 'pending' : 'draft';
}
