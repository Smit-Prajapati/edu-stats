import { afterEach, describe, expect, it, vi } from 'vitest';
import { ErrorCode } from '../../common/errors/errorCodes';
import { EnrollmentModel } from '../enrollments';
import { UserModel } from '../users';
import { ClassModel, ClassSubjectModel } from './class.model';
import { listTeachingClassStudents } from './class.service';

vi.mock('../academic-years', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../academic-years')>()),
  resolveYear: vi.fn(async () => ({ _id: '64b000000000000000000099' })),
}));

const SCHOOL = '64b0000000000000000000d4';
const TEACHER = '64b0000000000000000000e5';
const CLASS = '64b0000000000000000000a1';

afterEach(() => vi.restoreAllMocks());

function wire({ leads = false, teaches = false }) {
  vi.spyOn(ClassModel, 'exists').mockResolvedValue((leads ? { _id: CLASS } : null) as never);
  vi.spyOn(ClassSubjectModel, 'exists').mockResolvedValue((teaches ? { _id: 'x' } : null) as never);
  vi.spyOn(EnrollmentModel, 'find').mockReturnValue({
    select: () =>
      Promise.resolve([
        { studentUserId: 'u2', rollNumber: '2' },
        { studentUserId: 'u1', rollNumber: '1' },
      ]),
  } as never);
  vi.spyOn(UserModel, 'find').mockReturnValue({
    select: () =>
      Promise.resolve([
        { id: 'u2', name: 'Zoya Khan', photoPublicId: null, username: 's.zoyak.0001', passwordEnc: 'secret' },
        { id: 'u1', name: 'Aarav Patel', photoPublicId: null, username: 's.aaravp.0001' },
      ]),
  } as never);
}

describe('listTeachingClassStudents', () => {
  it('is "not found" for a class the teacher neither leads nor teaches in', async () => {
    wire({});
    await expect(listTeachingClassStudents(SCHOOL, TEACHER, CLASS)).rejects.toMatchObject({ code: ErrorCode.NotFound });
  });

  it('lists the students of a class the teacher leads, or teaches a subject in, by name', async () => {
    for (const access of [{ leads: true }, { teaches: true }]) {
      wire(access);
      const rows = await listTeachingClassStudents(SCHOOL, TEACHER, CLASS);
      expect(rows.map((r) => [r.name, r.rollNumber])).toEqual([
        ['Aarav Patel', '1'],
        ['Zoya Khan', '2'],
      ]);
    }
  });

  it('returns only id, name, roll number and photo: never a username, password or anything else', async () => {
    wire({ leads: true });
    const [row] = await listTeachingClassStudents(SCHOOL, TEACHER, CLASS);
    expect(Object.keys(row!).sort()).toEqual(['id', 'name', 'photoUrl', 'rollNumber']);
  });
});
