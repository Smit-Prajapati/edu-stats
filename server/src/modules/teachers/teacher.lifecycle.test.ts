import { afterEach, describe, expect, it, vi } from 'vitest';
import { ErrorCode } from '../../common/errors/errorCodes';
import * as years from '../academic-years';
import { ClassModel, ClassSubjectModel } from '../classes/internal';
import { UserModel } from '../users';
import { deactivateTeacher, deleteTeacher } from './teacher.lifecycle';

afterEach(() => vi.restoreAllMocks());

const TEACHER_ID = '64b000000000000000000001';
const CLASS_ID = '64b000000000000000000002';

function fakeTeacher() {
  return { _id: TEACHER_ID, id: TEACHER_ID, status: 'active', username: 't.ravi.0001', name: 'Ravi', save: vi.fn() };
}

describe('teacher lifecycle', () => {
  it('refuses to deactivate a class teacher without a replacement and changes nothing', async () => {
    const teacher = fakeTeacher();
    vi.spyOn(UserModel, 'findOne').mockResolvedValue(teacher as never);
    vi.spyOn(years, 'resolveYear').mockResolvedValue({ _id: 'year' } as never);
    vi.spyOn(ClassModel, 'find').mockResolvedValue([{ id: CLASS_ID, name: '7-A' }] as never);
    vi.spyOn(ClassSubjectModel, 'find').mockResolvedValue([] as never);
    const update = vi.spyOn(ClassModel, 'updateOne');

    await expect(
      deactivateTeacher('school-A', 'actor', TEACHER_ID, { classTeachers: [], subjects: [] }),
    ).rejects.toMatchObject({ code: ErrorCode.Validation });

    expect(update).not.toHaveBeenCalled();
    expect(teacher.status).toBe('active');
    expect(teacher.save).not.toHaveBeenCalled();
  });

  it('looks teachers up inside the caller school only', async () => {
    const findOne = vi.spyOn(UserModel, 'findOne').mockResolvedValue(null as never);
    await expect(deleteTeacher('school-A', 'actor', TEACHER_ID, 'x')).rejects.toMatchObject({ code: ErrorCode.NotFound });
    expect(findOne).toHaveBeenCalledWith(expect.objectContaining({ schoolId: 'school-A' }));
  });
});
