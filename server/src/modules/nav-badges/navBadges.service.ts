import { Permission } from '../../common/constants/permissions';
import { Role } from '../../common/constants/roles';
import type { AuthContext } from '../../common/types/express';
import { studentContext } from '../me/me.context';
import { upcomingTestFilter } from '../me/me.rules';
import { countOwnOpenRequests, countWaitingRequests } from '../rewards';
import { marksPendingSummary, TestModel } from '../tests';

/** Menu paths, as the client's navigation names them. Only what is waiting (more than 0) is sent. */
export const BADGE_PATHS = {
  upcomingTests: '/upcoming-tests',
  myRewards: '/my-rewards',
  tests: '/tests',
  requests: '/redemptions',
} as const;

/**
 * How many things are waiting behind each menu entry of the signed-in person, so the menu can show a dot or a number.
 * A student: tests coming up for their class, and their reward requests that are still open. Staff: tests whose date
 * passed without marks (their own, or the whole school for a principal) and reward requests waiting for a decision.
 * Counts only, built from the same rules as the pages themselves, and always limited to the caller.
 */
export async function navBadges(auth: AuthContext, now: Date = new Date()): Promise<Record<string, number>> {
  const out: Record<string, number> = {};
  const put = (path: string, count: number) => {
    if (count > 0) out[path] = count;
  };
  if (!auth.schoolId) return out;

  if (auth.role === Role.Student) {
    const ctx = await studentContext(auth.schoolId, auth.userId);
    const [upcoming, requests] = await Promise.all([
      ctx.yearId && ctx.classId
        ? TestModel.countDocuments(upcomingTestFilter({ schoolId: ctx.schoolId, yearId: ctx.yearId, classId: ctx.classId }, now))
        : 0,
      countOwnOpenRequests(ctx.schoolId, ctx.userId),
    ]);
    put(BADGE_PATHS.upcomingTests, upcoming);
    put(BADGE_PATHS.myRewards, requests);
    return out;
  }

  if (auth.role === Role.Principal || auth.role === Role.SchoolAdmin || auth.role === Role.Teacher) {
    const caller = { userId: auth.userId, role: auth.role };
    const [pending, waiting] = await Promise.all([
      auth.permissions.includes(Permission.TestsWrite) ? marksPendingSummary(auth, now).then((s) => s.total) : 0,
      auth.permissions.includes(Permission.RewardsApprove) ? countWaitingRequests(auth.schoolId, caller) : 0,
    ]);
    put(BADGE_PATHS.tests, pending);
    put(BADGE_PATHS.requests, waiting);
  }
  return out;
}
