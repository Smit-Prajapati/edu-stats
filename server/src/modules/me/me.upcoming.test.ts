import { afterEach, describe, expect, it, vi } from 'vitest';
import { SubjectModel } from '../subjects';
import { TestModel } from '../tests';
import type { StudentContext } from './me.context';
import { upcomingTests } from './me.service';

afterEach(() => vi.restoreAllMocks());

const ctx = (over: Partial<StudentContext> = {}) =>
  ({ schoolId: 's1', userId: 'u1', name: 'Asha', yearId: 'y1', classId: 'c1', className: '6A', ...over }) as unknown as StudentContext;

const now = new Date('2026-11-19T10:00:00Z');

function stubTests(rows: unknown[]) {
  const find = vi.spyOn(TestModel, 'find').mockReturnValue({
    sort: () => ({ skip: () => ({ limit: () => Promise.resolve(rows) }) }),
  } as never);
  vi.spyOn(TestModel, 'countDocuments').mockResolvedValue(rows.length as never);
  vi.spyOn(SubjectModel, 'find').mockReturnValue({ select: () => Promise.resolve([{ _id: 'sub1', name: 'Maths' }]) } as never);
  return find;
}

describe('upcomingTests (student)', () => {
  it('asks only for the student\'s own class, unpublished tests dated today or later', async () => {
    const find = stubTests([]);
    await upcomingTests(ctx(), { page: 1, pageSize: 20 }, now);
    expect(find).toHaveBeenCalledWith({
      schoolId: 's1',
      academicYearId: 'y1',
      classId: 'c1',
      status: 'draft',
      date: { $gte: new Date('2026-11-19T00:00:00.000Z') },
    });
  });

  it('shows nothing, and does not even query, for a student who is not in a class', async () => {
    const find = stubTests([]);
    const out = await upcomingTests(ctx({ classId: null }), { page: 1, pageSize: 20 }, now);
    expect(out.data).toEqual([]);
    expect(find).not.toHaveBeenCalled();
  });

  it('returns what is needed to prepare and nothing about results', async () => {
    stubTests([
      {
        id: 't1',
        name: 'Unit 2',
        subjectId: 'sub1',
        type: 'unit',
        typeLabel: '',
        date: new Date('2026-11-25'),
        maxMarks: 50,
        description: 'Chapters 3-4',
        instructions: 'Bring a calculator',
        teacherId: 'secret-teacher',
        pointsSnapshot: { a: 1 },
      },
    ]);
    const out = await upcomingTests(ctx(), { page: 1, pageSize: 20 }, now);
    expect(out.data[0]).toEqual({
      id: 't1',
      name: 'Unit 2',
      subjectName: 'Maths',
      type: 'unit',
      typeLabel: '',
      date: new Date('2026-11-25'),
      maxMarks: 50,
      description: 'Chapters 3-4',
      instructions: 'Bring a calculator',
    });
  });

  it('a limit gives the first few only (the home card)', async () => {
    stubTests([]);
    const out = await upcomingTests(ctx(), { page: 3, pageSize: 20, limit: 4 }, now);
    expect(out.meta).toMatchObject({ page: 1, pageSize: 4 });
  });
});
