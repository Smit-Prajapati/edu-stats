import { Role, type RoleValue } from './roles';

/**
 * Permission catalogue. Add entries per feature as modules are built.
 * Format: `<resource>:<action>`. Authorization checks permissions, not roles.
 */
export const Permission = {
  PlatformSchoolsManage: 'platform:schools.manage',
  SchoolManage: 'school:manage',
  UsersManage: 'users:manage',
  /** View (never change) the initial login details of teachers and students. */
  CredentialsView: 'credentials:view',
  /** Read the school's activity (audit) log. */
  AuditView: 'audit:view',
  /** Academic years, classes, subjects (school-wide structure). */
  AcademicsManage: 'academics:manage',
  StudentsRead: 'students:read',
  StudentsWrite: 'students:write',
  TestsWrite: 'tests:write',
  ResultsPublish: 'results:publish',
  /** See leaderboards, point history and achievements. */
  PointsView: 'points:view',
  /** Give or take away points by hand. */
  PointsAward: 'points:award',
  /** Change the school's point rules. */
  PointsManage: 'points:manage',
  /** Create and manage smartboard accounts and what each one shows. */
  BoardManage: 'board:manage',
  /** Read the board data of the smartboard's own classes. The ONLY permission a smartboard account has. */
  BoardView: 'board:view',
  /** A student's own home: their points, results, achievements and rewards. Only students hold it. */
  MeView: 'me:view',
  /** Spend one's own points on a reward (students). */
  RewardsRedeem: 'rewards:redeem',
  /** Create, edit and switch off the rewards a school offers. */
  RewardsManage: 'rewards:manage',
  /** Approve, reject and hand over redemptions (teachers only for students in their own classes). */
  RewardsApprove: 'rewards:approve',
} as const;

export type PermissionValue = (typeof Permission)[keyof typeof Permission];

const principalPermissions: PermissionValue[] = [
  Permission.SchoolManage,
  Permission.UsersManage,
  Permission.CredentialsView,
  Permission.AuditView,
  Permission.AcademicsManage,
  Permission.StudentsRead,
  Permission.StudentsWrite,
  Permission.TestsWrite,
  Permission.ResultsPublish,
  Permission.PointsView,
  Permission.PointsAward,
  Permission.PointsManage,
  Permission.BoardManage,
  Permission.RewardsManage,
  Permission.RewardsApprove,
];

/**
 * Default permissions per role. A user's own `permissions` array adds to these,
 * so principals can tune what school admins/teachers may do.
 * Super admin deliberately has no student-data permissions.
 */
export const defaultRolePermissions: Record<RoleValue, PermissionValue[]> = {
  [Role.SuperAdmin]: [Permission.PlatformSchoolsManage],
  [Role.Principal]: principalPermissions,
  [Role.SchoolAdmin]: [
    Permission.StudentsRead,
    Permission.StudentsWrite,
    Permission.UsersManage,
    Permission.CredentialsView,
    Permission.AuditView,
    Permission.AcademicsManage,
    Permission.PointsView,
    Permission.PointsAward,
    Permission.PointsManage,
    Permission.BoardManage,
    Permission.RewardsManage,
    Permission.RewardsApprove,
  ],
  [Role.Teacher]: [
    Permission.StudentsRead,
    Permission.TestsWrite,
    Permission.ResultsPublish,
    Permission.PointsView,
    Permission.PointsAward,
    Permission.RewardsApprove,
  ],
  [Role.Student]: [Permission.MeView, Permission.RewardsRedeem],
  [Role.Display]: [Permission.BoardView],
};

export function resolvePermissions(role: RoleValue, extra: readonly string[] = []): string[] {
  return [...new Set<string>([...defaultRolePermissions[role], ...extra])];
}
