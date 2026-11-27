import type { TestType, UpcomingTest } from '@/types/domain';

const DAY_MS = 24 * 60 * 60 * 1000;

/** Whole days from the start of `now`'s day (UTC, like the stored test dates) to the test's day. */
export function daysUntil(iso: string, now: Date = new Date()): number {
  const test = new Date(iso);
  const from = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const to = Date.UTC(test.getUTCFullYear(), test.getUTCMonth(), test.getUTCDate());
  return Math.round((to - from) / DAY_MS);
}

/** "Today", "Tomorrow", "In 5 days"; further out than a month, the plain date reads better. */
export function whenText(iso: string, now: Date = new Date()): string {
  const days = daysUntil(iso, now);
  if (days <= 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  if (days <= 30) return `In ${days} days`;
  return new Date(iso).toLocaleDateString(undefined, { dateStyle: 'medium', timeZone: 'UTC' });
}

/** A test's day as plain text ("18 Nov 2026"): test dates are whole days stored in UTC, so it is read in UTC. */
export function dayText(iso: string, locale?: string): string {
  return new Date(iso).toLocaleDateString(locale, { dateStyle: 'medium', timeZone: 'UTC' });
}

const TYPE_NAMES: Record<Exclude<TestType, 'custom'>, string> = {
  weekly: 'Weekly test',
  unit: 'Unit test',
  monthly: 'Monthly test',
  midterm: 'Midterm exam',
  final: 'Final exam',
};

export function testTypeText(test: Pick<UpcomingTest, 'type' | 'typeLabel'>): string {
  return test.type === 'custom' ? test.typeLabel || 'Test' : TYPE_NAMES[test.type];
}

/** The teacher's notes for the test, one line: the description, then the instructions. Empty when there are none. */
export function notesText(test: Pick<UpcomingTest, 'description' | 'instructions'>): string {
  return [test.description, test.instructions].filter(Boolean).join(' · ');
}
