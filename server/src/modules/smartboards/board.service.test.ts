import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ErrorCode } from '../../common/errors/errorCodes';
import { ClassModel } from '../classes/internal';
import { topByPoints } from '../points';
import { UserModel } from '../users';
import { BOARD_EVERYONE_MAX } from '../../config/boardConfig';
import { EnrollmentModel } from '../enrollments';
import { TestModel } from '../tests';
import { boardImproved, boardLeaderboard, boardStudents } from './board.service';
import { SmartboardModel } from './smartboard.model';

vi.mock('../points', async (importOriginal) => ({ ...(await importOriginal<typeof import('../points')>()), topByPoints: vi.fn() }));
vi.mock('../academic-years', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../academic-years')>()),
  findCurrentYear: vi.fn(async () => ({ _id: '64b000000000000000000099', id: '64b000000000000000000099' })),
}));

const A = '64b0000000000000000000a1';
const B = '64b0000000000000000000b2';
const C = '64b0000000000000000000c3';
const SCHOOL = '64b0000000000000000000d4';
const BOARD_USER = '64b0000000000000000000e5';

const yearClasses = [
  { id: A, name: 'Grade 6-A' },
  { id: B, name: 'Grade 6-B' },
  { id: C, name: 'Grade 6-C' },
];

/** Wires the models for a board that may show `classIds` (empty = the whole school). */
function setup({ classIds, active = true }: { classIds: string[]; active?: boolean }) {
  vi.spyOn(UserModel, 'findOne').mockReturnValue({ select: () => Promise.resolve(active ? { _id: BOARD_USER } : null) } as never);
  vi.spyOn(SmartboardModel, 'findOne').mockResolvedValue({ name: 'Class 6', show: 'both', slideSeconds: 15, classIds } as never);
  vi.spyOn(ClassModel, 'find').mockReturnValue({
    sort: () => ({ collation: () => ({ select: () => Promise.resolve(yearClasses) }) }),
  } as never);
  vi.mocked(topByPoints).mockResolvedValue([
    { rank: 1, studentUserId: 'secret-id', name: 'Aarav Patel', photoUrl: null, classId: A, className: 'Grade 6-A', points: 40 },
  ]);
}

const classIdsPassed = () => vi.mocked(topByPoints).mock.calls[0]![2];

beforeEach(() => vi.mocked(topByPoints).mockReset());
afterEach(() => vi.restoreAllMocks());

describe('subject leaderboard', () => {
  it("counts only the points of that subject's published tests in the board's classes", async () => {
    setup({ classIds: [A, C] });
    const find = vi.spyOn(TestModel, 'find').mockReturnValue({ select: () => Promise.resolve([{ _id: 't1' }, { _id: 't2' }]) } as never);
    await boardLeaderboard(SCHOOL, BOARD_USER, undefined, '64b0000000000000000000f6');
    expect(find.mock.calls[0]![0]).toMatchObject({ classId: { $in: [A, C] }, subjectId: '64b0000000000000000000f6', status: 'published' });
    expect(vi.mocked(topByPoints).mock.calls[0]![4]).toMatchObject({ testIds: ['t1', 't2'] });
  });

  it('is empty (and ranks nothing) when the subject has no published test there', async () => {
    setup({ classIds: [A] });
    vi.spyOn(TestModel, 'find').mockReturnValue({ select: () => Promise.resolve([]) } as never);
    expect(await boardLeaderboard(SCHOOL, BOARD_USER, undefined, '64b0000000000000000000f6')).toEqual([]);
    expect(topByPoints).not.toHaveBeenCalled();
  });
});

describe('board leaderboard scoping', () => {
  it('ranks only the classes the board was set up with', async () => {
    setup({ classIds: [A, C] });
    await boardLeaderboard(SCHOOL, BOARD_USER);
    expect(classIdsPassed()).toEqual([A, C]);
  });

  it('shows every class of the school when none were chosen', async () => {
    setup({ classIds: [] });
    await boardLeaderboard(SCHOOL, BOARD_USER);
    expect(classIdsPassed()).toEqual([A, B, C]);
  });

  it('ranks one class when asked for it (and it is on the board)', async () => {
    setup({ classIds: [A, B] });
    await boardLeaderboard(SCHOOL, BOARD_USER, B);
    expect(classIdsPassed()).toEqual([B]);
  });

  it('refuses a class that is not on this board, even if it exists in the school', async () => {
    setup({ classIds: [A, B] });
    await expect(boardLeaderboard(SCHOOL, BOARD_USER, C)).rejects.toMatchObject({ code: ErrorCode.NotFound });
    expect(topByPoints).not.toHaveBeenCalled();
  });

  it('returns only rank, name, photo address, class and points: no student id', async () => {
    setup({ classIds: [] });
    const rows = await boardLeaderboard(SCHOOL, BOARD_USER);
    expect(rows).toEqual([{ rank: 1, name: 'Aarav Patel', photoUrl: null, className: 'Grade 6-A', points: 40 }]);
  });

  it('asks for the improvement board over the last 30 days for most improved', async () => {
    setup({ classIds: [B] });
    await boardImproved(SCHOOL, BOARD_USER);
    expect(vi.mocked(topByPoints).mock.calls[0]![4]).toEqual({ board: 'improvement', period: 'month', photoPreset: 'board', ranking: 'dense' });
    expect(classIdsPassed()).toEqual([B]);
  });

  it('stops working at once for a deactivated board (the account is checked on every call)', async () => {
    setup({ classIds: [], active: false });
    await expect(boardLeaderboard(SCHOOL, BOARD_USER)).rejects.toMatchObject({ code: ErrorCode.SessionExpired });
    expect(topByPoints).not.toHaveBeenCalled();
  });
});

describe('board students (the neutral "Everyone" slide)', () => {
  const oid = (n: number) => `64b0000000000000000${String(n).padStart(5, '0')}`;

  /** Enrolments and users the models will return; `setup` has already wired the board and its classes. */
  function students(rows: { id: string; name: string; classId: string; photo?: string | null }[]) {
    const enrolFind = vi.spyOn(EnrollmentModel, 'find').mockReturnValue({
      select: () => Promise.resolve(rows.map((r) => ({ studentUserId: r.id, classId: r.classId }))),
    } as never);
    const userFind = vi.spyOn(UserModel, 'find').mockReturnValue({
      select: () => Promise.resolve(rows.map((r) => ({ id: r.id, name: r.name, photoPublicId: r.photo ?? null }))),
    } as never);
    return { enrolFind, userFind };
  }

  it('asks only for current enrolments of the board\'s own classes', async () => {
    setup({ classIds: [A, C] });
    const { enrolFind, userFind } = students([]);
    await boardStudents(SCHOOL, BOARD_USER);
    expect(enrolFind).toHaveBeenCalledWith(
      expect.objectContaining({ schoolId: SCHOOL, classId: { $in: [A, C] }, endedAt: null }),
    );
    expect(userFind).not.toHaveBeenCalledWith(expect.objectContaining({ role: 'teacher' }));
  });

  it('only lists active students of the same school', async () => {
    setup({ classIds: [] });
    const { userFind } = students([{ id: oid(1), name: 'Aarav Patel', classId: A }]);
    await boardStudents(SCHOOL, BOARD_USER);
    expect(userFind).toHaveBeenCalledWith(expect.objectContaining({ schoolId: SCHOOL, role: 'student', status: 'active' }));
  });

  it('orders by class (the board\'s class order) and then by name', async () => {
    setup({ classIds: [] });
    students([
      { id: oid(1), name: 'Zoya Khan', classId: A },
      { id: oid(2), name: 'Meera Shah', classId: B },
      { id: oid(3), name: 'Aarav Patel', classId: A },
    ]);
    const out = await boardStudents(SCHOOL, BOARD_USER);
    expect(out.map((s) => `${s.className}:${s.name}`)).toEqual(['Grade 6-A:Aarav Patel', 'Grade 6-A:Zoya Khan', 'Grade 6-B:Meera Shah']);
  });

  it('returns only name, class and photo address: no ids, points, ranks or marks', async () => {
    setup({ classIds: [] });
    students([{ id: oid(1), name: 'Aarav Patel', classId: A }]);
    const out = await boardStudents(SCHOOL, BOARD_USER);
    expect(out).toEqual([{ name: 'Aarav Patel', className: 'Grade 6-A', photoUrl: null }]);
    expect(Object.keys(out[0]!).sort()).toEqual(['className', 'name', 'photoUrl']);
  });

  it('stops at the configured cap', async () => {
    setup({ classIds: [] });
    students(Array.from({ length: BOARD_EVERYONE_MAX + 5 }, (_, i) => ({ id: oid(i + 1), name: `Student ${String(i).padStart(4, '0')}`, classId: A })));
    expect(await boardStudents(SCHOOL, BOARD_USER)).toHaveLength(BOARD_EVERYONE_MAX);
  });

  it('returns nothing, without asking for students, when the board has no classes', async () => {
    setup({ classIds: [] });
    vi.spyOn(ClassModel, 'find').mockReturnValue({ sort: () => ({ collation: () => ({ select: () => Promise.resolve([]) }) }) } as never);
    const { enrolFind } = students([]);
    expect(await boardStudents(SCHOOL, BOARD_USER)).toEqual([]);
    expect(enrolFind).not.toHaveBeenCalled();
  });

  it('stops working at once for a deactivated board', async () => {
    setup({ classIds: [], active: false });
    const { enrolFind } = students([]);
    await expect(boardStudents(SCHOOL, BOARD_USER)).rejects.toMatchObject({ code: ErrorCode.SessionExpired });
    expect(enrolFind).not.toHaveBeenCalled();
  });
});
