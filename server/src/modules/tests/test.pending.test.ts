import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AuthContext } from '../../common/types/express';
import { TestModel } from './test.model';
import { isMarksPending, marksPendingFilter, withStatusFilter } from './test.pending';
import { marksPendingSummary } from './test.service';
import { testListQuery } from './test.validator';

afterEach(() => vi.restoreAllMocks());

const now = new Date('2026-11-19T15:30:00Z');
const today = new Date('2026-11-19T00:00:00.000Z');

describe('isMarksPending (a draft whose date has passed)', () => {
  it('is true for a draft dated before today', () => {
    expect(isMarksPending({ status: 'draft', date: '2026-11-18T00:00:00Z' }, now)).toBe(true);
    expect(isMarksPending({ status: 'draft', date: new Date('2026-11-18T23:59:59Z') }, now)).toBe(true);
  });

  it('is false for a draft dated today (whatever the time of day) or later', () => {
    expect(isMarksPending({ status: 'draft', date: '2026-11-19T00:00:00Z' }, now)).toBe(false);
    expect(isMarksPending({ status: 'draft', date: '2026-11-25T00:00:00Z' }, now)).toBe(false);
  });

  it('is never true for a published test, however old', () => {
    expect(isMarksPending({ status: 'published', date: '2020-01-01T00:00:00Z' }, now)).toBe(false);
  });
});

describe('withStatusFilter (the Tests list status filter)', () => {
  const base = { schoolId: 's1' };
  /** The $or clauses of the status restriction, whatever the exact shape of the filter around them. */
  const orClauses = (statuses: ('draft' | 'pending' | 'published')[]) =>
    ((withStatusFilter(base, statuses, now) as unknown) as { $and: { $or: unknown[] }[] }).$and[0]!.$or;

  it('adds no restriction when nothing is chosen', () => {
    expect(withStatusFilter(base, undefined, now)).toBe(base);
    expect(withStatusFilter(base, [], now)).toBe(base);
  });

  it('draft means a draft that is not overdue; pending means an overdue draft; published stays published', () => {
    const clauses = (s: ('draft' | 'pending' | 'published')[]) => orClauses(s);
    expect(clauses(['draft'])).toEqual([{ status: 'draft', date: { $gte: today } }]);
    expect(clauses(['pending'])).toEqual([{ status: 'draft', date: { $lt: today } }]);
    expect(clauses(['published'])).toEqual([{ status: 'published' }]);
    expect(clauses(['pending', 'published'])).toEqual([{ status: 'draft', date: { $lt: today } }, { status: 'published' }]);
  });

  it('the clauses split drafts exactly where isMarksPending does, so list badge and filter never disagree', () => {
    const [draft] = orClauses(['draft']) as { date: { $gte: Date } }[];
    const [pending] = orClauses(['pending']) as { date: { $lt: Date } }[];
    for (const date of ['2026-11-18T23:59:59.999Z', '2026-11-19T00:00:00.000Z', '2026-12-01T00:00:00.000Z']) {
      const t = new Date(date).getTime();
      const inDraft = t >= draft!.date.$gte.getTime();
      const inPending = t < pending!.date.$lt.getTime();
      expect(inDraft).toBe(!inPending);
      expect(inPending).toBe(isMarksPending({ status: 'draft', date }, now));
    }
  });

  it("keeps a teacher's visibility $or intact (the status choice goes in $and)", () => {
    const teacherBase = { schoolId: 's1', $or: [{ teacherId: 't1' }, { classId: { $in: ['c1'] } }] };
    const out = withStatusFilter(teacherBase, ['pending'], now) as typeof teacherBase & { $and: unknown[] };
    expect(out.$or).toEqual(teacherBase.$or);
    expect(out.$and).toHaveLength(1);
  });
});

describe('GET /api/tests?status= accepts "pending"', () => {
  it('parses draft, pending and published, and rejects anything else', () => {
    expect(testListQuery.parse({ status: 'draft,pending,published' }).status).toEqual(['draft', 'pending', 'published']);
    expect(testListQuery.safeParse({ status: 'overdue' }).success).toBe(false);
  });
});

describe('marksPendingFilter', () => {
  it('is drafts dated before today', () => {
    expect(marksPendingFilter(now)).toEqual({ status: 'draft', date: { $lt: today } });
  });
});

describe('marksPendingSummary', () => {
  const auth = (role: AuthContext['role'], userId: string): AuthContext => ({
    userId,
    role,
    schoolId: '64b000000000000000000001',
    sessionId: 's',
    permissions: [],
  });

  it("counts only a teacher's OWN overdue drafts and shows no breakdown", async () => {
    const count = vi.spyOn(TestModel, 'countDocuments').mockResolvedValue(3 as never);
    const out = await marksPendingSummary(auth('teacher', 'teacher-1'), now);
    expect(out).toEqual({ total: 3, teachers: [] });
    expect(count).toHaveBeenCalledWith({
      schoolId: '64b000000000000000000001',
      status: 'draft',
      date: { $lt: today },
      teacherId: 'teacher-1',
    });
  });
});
