import { afterEach, describe, expect, it, vi } from 'vitest';
import { ErrorCode } from '../../common/errors/errorCodes';
import { escapeRegex } from '../../common/utils/pagination';
import { parseObjectId } from '../../common/utils/mongo';
import { Permission, resolvePermissions } from '../../common/constants/permissions';
import { Role } from '../../common/constants/roles';
import { generateTempPassword } from '../users';
import { ClassModel } from './class.model';
import { updateClass } from './class.service';

afterEach(() => vi.restoreAllMocks());

describe('tenant isolation (classes)', () => {
  it('always scopes lookups by the caller schoolId', async () => {
    const findOne = vi.spyOn(ClassModel, 'findOne').mockResolvedValue(null as never);
    const classId = '64b000000000000000000009';

    await expect(updateClass('school-A', classId, { name: 'New' })).rejects.toMatchObject({ code: ErrorCode.NotFound });

    expect(findOne).toHaveBeenCalledWith(expect.objectContaining({ schoolId: 'school-A' }));
  });

  it('treats malformed ids as not found instead of a server error', () => {
    expect(() => parseObjectId('not-an-id')).toThrowError(expect.objectContaining({ code: ErrorCode.NotFound }));
  });
});

describe('helpers', () => {
  it('generates readable, unique temporary passwords', () => {
    const a = generateTempPassword();
    expect(a).toHaveLength(10);
    expect(a).toMatch(/^[A-HJ-NP-Za-km-z2-9]+$/); // no 0 O 1 l I
    expect(a).not.toBe(generateTempPassword());
  });

  it('escapes regex characters from search input', () => {
    expect(new RegExp(escapeRegex('a.b(c')).test('a.b(c')).toBe(true);
    expect(new RegExp(escapeRegex('a.b')).test('axb')).toBe(false);
  });
});

describe('permissions', () => {
  it('keeps student-data and school management away from the super admin and teachers', () => {
    expect(resolvePermissions(Role.SuperAdmin)).not.toContain(Permission.StudentsRead);
    expect(resolvePermissions(Role.Teacher)).not.toContain(Permission.AcademicsManage);
    expect(resolvePermissions(Role.Teacher)).not.toContain(Permission.UsersManage);
    expect(resolvePermissions(Role.Principal)).toContain(Permission.AcademicsManage);
  });
});
