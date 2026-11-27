import { Types } from 'mongoose';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { EnrollmentModel } from '../enrollments';
import { UserModel } from '../users';
import { PointTransactionModel } from './points.model';
import { topByPoints } from './points.service';

const id = (n: number) => new Types.ObjectId(`64b0000000000000000000${n.toString(16).padStart(2, '0')}`);

/** Wires a ledger where students 1..n have the given points, best first. */
function wire(points: number[]) {
  const students = points.map((_, i) => id(i + 1));
  vi.spyOn(EnrollmentModel, 'find').mockResolvedValue(students.map((s) => ({ studentUserId: s, classId: id(200) })) as never);
  vi.spyOn(PointTransactionModel, 'aggregate').mockResolvedValue(students.map((s, i) => ({ _id: s, points: points[i]! })) as never);
  vi.spyOn(UserModel, 'find').mockReturnValue({
    select: () => Promise.resolve(students.map((s, i) => ({ id: String(s), name: `S${i + 1}`, photoPublicId: null }))),
  } as never);
}

const run = () => topByPoints('64b0000000000000000000aa', id(99), [String(id(200))], new Map(), { board: 'overall', period: 'all' });

afterEach(() => vi.restoreAllMocks());

describe('topByPoints ties', () => {
  it('keeps everyone who shares a rank inside the top 10, so a tie is never cut in half', async () => {
    // 1 student on 50, then 9 tied on 40 (ranks 2 x9), then one on 10 (rank 11, outside the top 10).
    wire([50, ...Array(9).fill(40), 10]);
    const rows = await run();
    expect(rows).toHaveLength(10);
    expect(rows.map((r) => r.rank)).toEqual([1, 2, 2, 2, 2, 2, 2, 2, 2, 2]);
  });

  it('shows all of a large tie at the top, not just ten of them', async () => {
    wire([30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 5]);
    const rows = await run();
    expect(rows).toHaveLength(12);
    expect(new Set(rows.map((r) => r.rank))).toEqual(new Set([1]));
  });

  it('still stops at rank 10 when nobody ties', async () => {
    wire(Array.from({ length: 15 }, (_, i) => 100 - i));
    expect((await run()).map((r) => r.rank)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  });
});

describe('topByPoints dense ranking (smartboards)', () => {
  const dense = () =>
    topByPoints('64b0000000000000000000aa', id(99), [String(id(200))], new Map(), { board: 'overall', period: 'all', ranking: 'dense' });

  it('gives each group of equal scores its own place: five on top, five second, five third', async () => {
    wire([50, 50, 50, 50, 50, 40, 40, 40, 40, 40, 30, 30, 30, 30, 30, 20]);
    const rows = await dense();
    expect(rows.map((r) => r.rank)).toEqual([1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 4]);
  });

  it('cuts at the 10th place, never inside a group', async () => {
    wire(Array.from({ length: 14 }, (_, i) => 100 - Math.floor(i / 2))); // seven pairs on 100, 99, ... 94: places 1 to 7
    expect((await dense()).map((r) => r.rank)).toEqual([1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7]);
    wire(Array.from({ length: 24 }, (_, i) => 100 - Math.floor(i / 2))); // twelve pairs: places 1 to 12, only 1 to 10 shown
    expect(Math.max(...(await dense()).map((r) => r.rank))).toBe(10);
  });

  it('leaves the default (competition) ranking alone, which students rely on', async () => {
    wire([50, 50, 40]);
    expect((await run()).map((r) => r.rank)).toEqual([1, 1, 3]);
  });
});
