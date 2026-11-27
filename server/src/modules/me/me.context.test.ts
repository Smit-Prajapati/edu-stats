import { afterEach, describe, expect, it, vi } from 'vitest';
import { ErrorCode } from '../../common/errors/errorCodes';
import * as years from '../academic-years';
import { UserModel } from '../users';
import { studentContext } from './me.context';

afterEach(() => vi.restoreAllMocks());

describe('studentContext (every /api/me answer is scoped by this)', () => {
  it('looks the caller up as an ACTIVE STUDENT of their own school, by the id from the token', async () => {
    const findOne = vi.spyOn(UserModel, 'findOne').mockReturnValue({ select: () => Promise.resolve(null) } as never);
    await expect(studentContext('school-A', 'user-1')).rejects.toMatchObject({ code: ErrorCode.Forbidden });
    expect(findOne).toHaveBeenCalledWith({ _id: 'user-1', schoolId: 'school-A', role: 'student', status: 'active' });
  });

  it('turns away teachers, principals and deactivated students (the lookup finds nobody)', async () => {
    vi.spyOn(UserModel, 'findOne').mockReturnValue({ select: () => Promise.resolve(null) } as never);
    vi.spyOn(years, 'findCurrentYear').mockResolvedValue(null as never);
    await expect(studentContext('school-A', 'a-teacher')).rejects.toMatchObject({ statusCode: 403 });
  });

  it('gives a student who is not in a class a context with no class, instead of failing', async () => {
    vi.spyOn(UserModel, 'findOne').mockReturnValue({ select: () => Promise.resolve({ name: 'Asha' }) } as never);
    vi.spyOn(years, 'findCurrentYear').mockResolvedValue(null as never);
    await expect(studentContext('school-A', 'user-1')).resolves.toMatchObject({ name: 'Asha', classId: null, yearId: null, className: '' });
  });
});
