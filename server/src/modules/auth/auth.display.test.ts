import bcrypt from 'bcryptjs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ErrorCode } from '../../common/errors/errorCodes';
import * as academicYears from '../academic-years';
import { SchoolModel } from '../schools';
import { UserModel } from '../users';
import { login, refreshTtlMs } from './auth.service';
import { SessionModel } from './session.model';

afterEach(() => vi.restoreAllMocks());

const meta = { userAgent: 'smartboard', ip: '127.0.0.1' };
const DAY = 24 * 60 * 60 * 1000;

function stubBoard(status: string, schoolStatus = 'active') {
  const user = {
    _id: 'u1',
    id: 'u1',
    name: 'Class 6A',
    username: 'b.class6a.0001',
    status,
    role: 'display',
    schoolId: 's1',
    permissions: [],
    passwordHash: bcrypt.hashSync('board-password', 4),
    save: () => Promise.resolve(),
  };
  vi.spyOn(UserModel, 'findOne').mockReturnValue({ select: () => Promise.resolve(user) } as never);
  vi.spyOn(SchoolModel, 'findById').mockReturnValue({
    select: () => ({ lean: () => Promise.resolve({ status: schoolStatus }) }),
  } as never);
  vi.spyOn(academicYears, 'findCurrentYear').mockReturnValue({ then: (resolve: (v: unknown) => unknown) => resolve({ name: '2026-27' }) } as never);
  vi.spyOn(SessionModel, 'create').mockResolvedValue({ id: 'session-1' } as never);
}

describe('smartboard sign-in', () => {
  it('signs in with a username and gets only the board:view permission', async () => {
    stubBoard('active');
    const result = await login('b.class6a.0001', 'board-password', meta);
    expect(result.user.role).toBe('display');
    expect(result.user.permissions).toEqual(['board:view']);
  });

  it('carries the school name and current academic year for the top bar', async () => {
    stubBoard('active');
    const result = await login('b.class6a.0001', 'board-password', meta);
    expect(result.user.academicYear).toBe('2026-27');
  });

  it('stays signed in much longer than people do (30 days by default)', async () => {
    stubBoard('active');
    const result = await login('b.class6a.0001', 'board-password', meta);
    expect(result.refreshMaxAgeMs).toBe(30 * DAY);
    expect(refreshTtlMs('teacher')).toBe(7 * DAY);
    expect(refreshTtlMs('display')).toBeGreaterThan(refreshTtlMs('principal'));
  });

  it('refuses a deactivated board', async () => {
    stubBoard('inactive');
    await expect(login('b.class6a.0001', 'board-password', meta)).rejects.toMatchObject({ code: ErrorCode.InvalidCredentials });
  });

  it('refuses a board of a school that is not approved', async () => {
    stubBoard('active', 'suspended');
    await expect(login('b.class6a.0001', 'board-password', meta)).rejects.toMatchObject({ code: ErrorCode.SchoolSuspended });
  });

  it('refuses a wrong password', async () => {
    stubBoard('active');
    await expect(login('b.class6a.0001', 'nope', meta)).rejects.toMatchObject({ code: ErrorCode.InvalidCredentials });
  });
});
