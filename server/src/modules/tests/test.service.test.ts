import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AuthContext } from '../../common/types/express';
import { ErrorCode } from '../../common/errors/errorCodes';
import { ClassModel } from '../classes/internal';
import { TestModel } from './test.model';
import { SubjectModel } from '../subjects';
import { UserModel } from '../users';
import { listTests } from './test.service';
import { saveMarks } from './test.service';

afterEach(() => vi.restoreAllMocks());

const SCHOOL = '64b000000000000000000001';
const TEST_ID = '64b000000000000000000010';
const ENTRY = { studentUserId: '64b000000000000000000011', status: 'present' as const, marks: 5 };

const auth = (role: AuthContext['role'], userId: string): AuthContext => ({
  userId,
  role,
  schoolId: SCHOOL,
  sessionId: 's',
  permissions: [],
});

function stubTest(doc: Record<string, unknown>) {
  vi.spyOn(ClassModel, 'find').mockReturnValue({ select: () => Promise.resolve([]) } as never);
  return vi.spyOn(TestModel, 'findOne').mockResolvedValue({ id: TEST_ID, ...doc } as never);
}

describe('test access rules', () => {
  it("scopes a teacher's lookup to their own tests and stops them editing another teacher's", async () => {
    const findOne = stubTest({ teacherId: 'someone-else', status: 'draft' });

    await expect(saveMarks(auth('teacher', 'teacher-1'), TEST_ID, { entries: [ENTRY] })).rejects.toMatchObject({
      code: ErrorCode.Forbidden,
    });

    const filter = findOne.mock.calls[0]![0] as unknown as Record<string, unknown>;
    expect(filter.schoolId).toBe(SCHOOL);
    expect(filter.$or).toEqual(expect.arrayContaining([{ teacherId: 'teacher-1' }]));
  });

  it('requires a reason to change published marks', async () => {
    stubTest({ teacherId: 'teacher-1', status: 'published' });
    await expect(saveMarks(auth('principal', 'principal-1'), TEST_ID, { entries: [ENTRY] })).rejects.toMatchObject({
      code: ErrorCode.Validation,
    });
  });
});

describe('list rows say whether the caller may manage each test', () => {
  const row = (id: string, teacherId: string) => ({ id, teacherId, classId: 'c1', subjectId: 's1', name: id, type: 'unit', typeLabel: '', date: new Date(), maxMarks: 10, status: 'draft' });

  function stubList(tests: ReturnType<typeof row>[]) {
    vi.spyOn(ClassModel, 'find').mockImplementation((() => {
      const rows = [{ _id: 'c1', id: 'c1', name: '8-A' }];
      const result = Promise.resolve(rows) as Promise<typeof rows> & { select: () => Promise<typeof rows> };
      result.select = () => Promise.resolve(rows);
      return result;
    }) as never);
    vi.spyOn(SubjectModel, 'find').mockReturnValue({ select: () => Promise.resolve([{ id: 's1', name: 'Science' }]) } as never);
    vi.spyOn(UserModel, 'find').mockReturnValue({ select: () => Promise.resolve([{ id: 'teacher-1', name: 'Anita' }]) } as never);
    vi.spyOn(TestModel, 'find').mockReturnValue({
      sort: () => ({ collation: () => ({ skip: () => ({ limit: () => Promise.resolve(tests) }) }) }),
    } as never);
    vi.spyOn(TestModel, 'countDocuments').mockResolvedValue(tests.length as never);
  }

  const query = { page: 1, pageSize: 20 } as never;

  it("marks another teacher's test as not manageable for a class teacher, and their own as manageable", async () => {
    stubList([row('mine', 'teacher-1'), row('theirs', 'teacher-2')]);
    const { data } = await listTests(auth('teacher', 'teacher-1'), query);
    expect(data.map((t) => [t.id, t.canManage])).toEqual([
      ['mine', true],
      ['theirs', false],
    ]);
  });

  it("filters a teacher's list to their own tests, or to the others' they may see, when asked", async () => {
    stubList([row('mine', 'teacher-1')]);
    const find = TestModel.find as unknown as ReturnType<typeof vi.fn>;
    await listTests(auth('teacher', 'teacher-1'), { page: 1, pageSize: 20, owner: 'mine' } as never);
    expect(find.mock.calls.at(-1)![0]).toMatchObject({ teacherId: 'teacher-1' });
    await listTests(auth('teacher', 'teacher-1'), { page: 1, pageSize: 20, owner: 'others' } as never);
    expect(find.mock.calls.at(-1)![0]).toMatchObject({ teacherId: { $ne: 'teacher-1' } });
  });

  it('ignores the owner filter for a principal', async () => {
    stubList([row('a', 'teacher-1')]);
    const find = TestModel.find as unknown as ReturnType<typeof vi.fn>;
    await listTests(auth('principal', 'principal-1'), { page: 1, pageSize: 20, owner: 'mine' } as never);
    expect(find.mock.calls.at(-1)![0]).not.toHaveProperty('teacherId');
  });

  it('lets a principal manage every test', async () => {
    stubList([row('a', 'teacher-1'), row('b', 'teacher-2')]);
    const { data } = await listTests(auth('principal', 'principal-1'), query);
    expect(data.every((t) => t.canManage)).toBe(true);
  });
});
