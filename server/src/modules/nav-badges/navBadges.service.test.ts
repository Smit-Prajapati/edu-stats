import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AuthContext } from '../../common/types/express';
import * as rewards from '../rewards';
import * as tests from '../tests';
import { navBadges } from './navBadges.service';

vi.mock('../me/me.context', () => ({
  studentContext: vi.fn(async () => ({ schoolId: 's1', userId: 'u1', name: 'A', yearId: 'y1', classId: 'c1', className: '6-A' })),
}));
vi.mock('../rewards', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../rewards')>()),
  countOwnOpenRequests: vi.fn(),
  countWaitingRequests: vi.fn(),
}));
vi.mock('../tests', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../tests')>()),
  marksPendingSummary: vi.fn(),
}));

const auth = (role: AuthContext['role'], permissions: string[] = []): AuthContext => ({
  userId: 'u1',
  role,
  schoolId: 's1',
  sessionId: 'x',
  permissions,
});

afterEach(() => vi.restoreAllMocks());

describe('navBadges', () => {
  it("counts a student's upcoming tests and open reward requests, and leaves out zeros", async () => {
    vi.spyOn(tests.TestModel, 'countDocuments').mockResolvedValue(3 as never);
    vi.mocked(rewards.countOwnOpenRequests).mockResolvedValue(2);
    expect(await navBadges(auth('student'))).toEqual({ '/upcoming-tests': 3, '/my-rewards': 2 });

    vi.spyOn(tests.TestModel, 'countDocuments').mockResolvedValue(0 as never);
    vi.mocked(rewards.countOwnOpenRequests).mockResolvedValue(0);
    expect(await navBadges(auth('student'))).toEqual({});
  });

  it('counts tests waiting for marks and requests waiting for a decision for staff who can act on them', async () => {
    vi.mocked(tests.marksPendingSummary).mockResolvedValue({ total: 4, teachers: [] });
    vi.mocked(rewards.countWaitingRequests).mockResolvedValue(5);
    expect(await navBadges(auth('principal', ['tests:write', 'rewards:approve']))).toEqual({ '/tests': 4, '/redemptions': 5 });
  });

  it('does not count what the person cannot open', async () => {
    vi.mocked(tests.marksPendingSummary).mockResolvedValue({ total: 4, teachers: [] });
    vi.mocked(rewards.countWaitingRequests).mockResolvedValue(5);
    expect(await navBadges(auth('teacher', ['tests:write']))).toEqual({ '/tests': 4 });
    expect(rewards.countWaitingRequests).not.toHaveBeenCalled();
  });

  it('is empty for a smartboard, a platform admin or anyone without a school', async () => {
    expect(await navBadges(auth('display'))).toEqual({});
    expect(await navBadges({ ...auth('super_admin'), schoolId: null })).toEqual({});
  });
});
