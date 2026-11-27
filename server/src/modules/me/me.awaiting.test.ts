import { afterEach, describe, expect, it, vi } from 'vitest';
import { SubjectModel } from '../subjects';
import { TestModel } from '../tests';
import type { StudentContext } from './me.context';
import { awaitingResultsFilter } from './me.rules';
import { awaitingResults } from './me.service';

afterEach(() => vi.restoreAllMocks());

const ctx = (over: Partial<StudentContext> = {}) =>
  ({ schoolId: 's1', userId: 'u1', name: 'Asha', yearId: 'y1', classId: 'c1', className: '6A', ...over }) as unknown as StudentContext;

const now = new Date('2026-11-19T15:30:00Z');

function stubTests(rows: unknown[]) {
  const find = vi.spyOn(TestModel, 'find').mockReturnValue({ sort: () => ({ limit: () => Promise.resolve(rows) }) } as never);
  vi.spyOn(SubjectModel, 'find').mockReturnValue({ select: () => Promise.resolve([{ _id: 'sub1', name: 'Maths' }]) } as never);
  return find;
}

describe('awaitingResultsFilter', () => {
  const filter = awaitingResultsFilter({ schoolId: 's1', yearId: 'y1', classId: 'c1' }, now);

  it("is limited to the student's own school, year and class", () => {
    expect(filter).toMatchObject({ schoolId: 's1', academicYearId: 'y1', classId: 'c1' });
  });

  it('only includes unpublished tests', () => {
    expect(filter.status).toBe('draft');
  });

  it('excludes today (still upcoming) and anything older than 30 days', () => {
    expect(filter.date.$lt.toISOString()).toBe('2026-11-19T00:00:00.000Z');
    expect(filter.date.$gte.toISOString()).toBe('2026-10-20T00:00:00.000Z');
  });
});

describe('awaitingResults (student)', () => {
  it('asks only for the own class, unpublished, dated yesterday back to 30 days', async () => {
    const find = stubTests([]);
    await awaitingResults(ctx(), now);
    expect(find).toHaveBeenCalledWith({
      schoolId: 's1',
      academicYearId: 'y1',
      classId: 'c1',
      status: 'draft',
      date: { $gte: new Date('2026-10-20T00:00:00.000Z'), $lt: new Date('2026-11-19T00:00:00.000Z') },
    });
  });

  it('shows nothing, and does not even query, for a student who is not in a class', async () => {
    const find = stubTests([]);
    expect(await awaitingResults(ctx({ classId: null }), now)).toEqual([]);
    expect(await awaitingResults(ctx({ yearId: null }), now)).toEqual([]);
    expect(find).not.toHaveBeenCalled();
  });

  it('returns only what identifies the test: no marks, teacher or lateness', async () => {
    stubTests([
      {
        id: 't1',
        name: 'Unit 2',
        subjectId: 'sub1',
        type: 'unit',
        typeLabel: '',
        date: new Date('2026-11-18'),
        maxMarks: 50,
        teacherId: 'secret-teacher',
        description: 'private note',
        pointsSnapshot: { a: 1 },
      },
    ]);
    const out = await awaitingResults(ctx(), now);
    expect(out).toEqual([{ id: 't1', name: 'Unit 2', subjectName: 'Maths', type: 'unit', typeLabel: '', date: new Date('2026-11-18') }]);
  });
});
