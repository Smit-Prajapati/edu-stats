import bcrypt from 'bcryptjs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ErrorCode } from '../../common/errors/errorCodes';
import { SchoolModel } from '../schools';
import { UserModel } from '../users';
import { login } from './auth.service';

afterEach(() => vi.restoreAllMocks());

const meta = { userAgent: 'test', ip: '127.0.0.1' };

function stubAccount(schoolStatus: string, password = 'correct-password') {
  const user = {
    status: 'active',
    role: 'principal',
    schoolId: 's1',
    passwordHash: bcrypt.hashSync(password, 4),
  };
  vi.spyOn(UserModel, 'findOne').mockReturnValue({ select: () => Promise.resolve(user) } as never);
  vi.spyOn(SchoolModel, 'findById').mockReturnValue({
    select: () => ({ lean: () => Promise.resolve({ status: schoolStatus }) }),
  } as never);
}

describe('school approval gate on login', () => {
  it('blocks a principal whose school is pending approval', async () => {
    stubAccount('pending');
    await expect(login('p@example.com', 'correct-password', meta)).rejects.toMatchObject({
      code: ErrorCode.SchoolPending,
    });
  });

  it('blocks a suspended school', async () => {
    stubAccount('suspended');
    await expect(login('p@example.com', 'correct-password', meta)).rejects.toMatchObject({
      code: ErrorCode.SchoolSuspended,
    });
  });

  it('does not reveal the school status to someone with the wrong password', async () => {
    stubAccount('pending');
    await expect(login('p@example.com', 'wrong-password', meta)).rejects.toMatchObject({
      code: ErrorCode.InvalidCredentials,
    });
  });
});
