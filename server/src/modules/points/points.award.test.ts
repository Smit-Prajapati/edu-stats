import { afterEach, describe, expect, it, vi } from 'vitest';
import { ResultModel, TestModel } from '../tests/test.model';
import { syncTestPoints } from './points.award';
import { PointTransactionModel, StudentAchievementModel } from './points.model';
import { DEFAULT_POINT_SETTINGS } from './points.rules';

afterEach(() => vi.restoreAllMocks());

const oid = (n: number) => `64b0000000000000000000${String(n).padStart(2, '0')}`;
const test = {
  _id: oid(1),
  schoolId: oid(2),
  classId: oid(3),
  subjectId: oid(4),
  academicYearId: oid(5),
  date: new Date('2026-11-01'),
  maxMarks: 50,
  pointsSnapshot: DEFAULT_POINT_SETTINGS,
};

/** Wires the models: current results, what the ledger already holds, and no earlier test. */
function setup(results: { student: string; status: string; marks: number | null }[], held: { student: string; rule: string; points: number }[]) {
  const docs = results.map((r) => ({ testId: test._id, studentUserId: r.student, status: r.status, marks: r.marks }));
  vi.spyOn(ResultModel, 'find').mockImplementation(((filter: { testId?: unknown }) =>
    Promise.resolve(filter.testId ? docs : docs)) as never);
  vi.spyOn(TestModel, 'findOne').mockReturnValue({ sort: () => Promise.resolve(null) } as never);
  vi.spyOn(TestModel, 'find').mockReturnValue({ select: () => Promise.resolve([{ _id: test._id, maxMarks: 50 }]) } as never);
  vi.spyOn(PointTransactionModel, 'aggregate').mockResolvedValue(
    held.map((h) => ({ _id: { student: h.student, rule: h.rule }, points: h.points, rows: 1 })) as never,
  );
  const insert = vi.spyOn(PointTransactionModel, 'insertMany').mockResolvedValue([] as never);
  vi.spyOn(StudentAchievementModel, 'insertMany').mockResolvedValue([] as never);
  return insert;
}

const rowsOf = (insert: ReturnType<typeof setup>) => (insert.mock.calls[0]?.[0] ?? []) as { studentUserId: string; ruleKey: string; kind: string; points: number }[];

describe('syncTestPoints', () => {
  const marks = [
    { student: 'a', status: 'present', marks: 46 },
    { student: 'b', status: 'present', marks: 41 },
    { student: 'c', status: 'present', marks: 28 },
    { student: 'd', status: 'absent', marks: null },
  ];

  it('writes the awards as "auto" rows the first time', async () => {
    const insert = setup(marks, []);
    await syncTestPoints(test as never);
    const rows = rowsOf(insert);
    expect(rows.every((r) => r.kind === 'auto')).toBe(true);
    expect(rows.filter((r) => r.studentUserId === 'a').reduce((s, r) => s + r.points, 0)).toBe(5 + 20 + 15);
    expect(rows.some((r) => r.studentUserId === 'd')).toBe(false); // absent: nothing
  });

  it('writes nothing when the ledger already matches (safe to run twice)', async () => {
    const insert = setup(marks, [
      { student: 'a', rule: 'participation', points: 5 },
      { student: 'a', rule: 'band', points: 20 },
      { student: 'a', rule: 'rank', points: 15 },
      { student: 'b', rule: 'participation', points: 5 },
      { student: 'b', rule: 'band', points: 15 },
      { student: 'b', rule: 'rank', points: 10 },
      { student: 'c', rule: 'participation', points: 5 },
      { student: 'c', rule: 'band', points: 5 },
      { student: 'c', rule: 'rank', points: 5 },
    ]);
    await syncTestPoints(test as never);
    expect(insert).not.toHaveBeenCalled();
  });

  it('adds a correction row with the difference when a mark was corrected', async () => {
    // b was awarded for 82% but the correction makes b absent: everything b earned is taken back.
    const corrected = marks.map((m) => (m.student === 'b' ? { ...m, status: 'absent', marks: null } : m));
    const insert = setup(corrected, [
      { student: 'a', rule: 'participation', points: 5 },
      { student: 'a', rule: 'band', points: 20 },
      { student: 'a', rule: 'rank', points: 15 },
      { student: 'b', rule: 'participation', points: 5 },
      { student: 'b', rule: 'band', points: 15 },
      { student: 'b', rule: 'rank', points: 10 },
      { student: 'c', rule: 'participation', points: 5 },
      { student: 'c', rule: 'band', points: 5 },
      { student: 'c', rule: 'rank', points: 5 },
    ]);
    await syncTestPoints(test as never);
    const rows = rowsOf(insert);
    const forB = rows.filter((r) => r.studentUserId === 'b');
    expect(forB.every((r) => r.kind === 'correction' && r.points < 0)).toBe(true);
    expect(forB.reduce((s, r) => s + r.points, 0)).toBe(-(5 + 15 + 10));
    // c moves up to rank 2 only if enough students stay ranked: two scored students means no rank bonus at all
    expect(rows.filter((r) => r.studentUserId === 'c' && r.ruleKey === 'rank').every((r) => r.points < 0)).toBe(true);
  });
});
