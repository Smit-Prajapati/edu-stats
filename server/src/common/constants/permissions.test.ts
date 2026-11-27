import { describe, expect, it } from 'vitest';
import { Permission, defaultRolePermissions, resolvePermissions } from './permissions';
import { ALL_ROLES, Role, SCHOOL_ROLES } from './roles';

describe('smartboard (display) role', () => {
  it('holds exactly one permission: reading board data', () => {
    expect(defaultRolePermissions[Role.Display]).toEqual([Permission.BoardView]);
    expect(resolvePermissions(Role.Display)).toEqual(['board:view']);
  });

  it('is a school role, so it needs a school and an active school to sign in', () => {
    expect(SCHOOL_ROLES).toContain(Role.Display);
    expect(ALL_ROLES).toContain(Role.Display);
  });

  it('can neither manage boards nor see any staff data', () => {
    const perms = resolvePermissions(Role.Display);
    for (const p of Object.values(Permission)) {
      if (p !== Permission.BoardView) expect(perms).not.toContain(p);
    }
  });

  it('is managed (not used) by principals and school admins; nobody else can manage boards', () => {
    expect(resolvePermissions(Role.Principal)).toContain(Permission.BoardManage);
    expect(resolvePermissions(Role.SchoolAdmin)).toContain(Permission.BoardManage);
    expect(resolvePermissions(Role.Teacher)).not.toContain(Permission.BoardManage);
    expect(resolvePermissions(Role.Teacher)).not.toContain(Permission.BoardView);
    expect(resolvePermissions(Role.Principal)).not.toContain(Permission.BoardView);
  });
});

describe('student role (Phase 5)', () => {
  it('holds only the two student permissions: their own home and redeeming', () => {
    expect(resolvePermissions(Role.Student).sort()).toEqual([Permission.MeView, Permission.RewardsRedeem].sort());
  });

  it('only students can open /api/me or redeem: staff and boards cannot', () => {
    for (const role of [Role.Principal, Role.SchoolAdmin, Role.Teacher, Role.Display, Role.SuperAdmin]) {
      expect(resolvePermissions(role)).not.toContain(Permission.MeView);
      expect(resolvePermissions(role)).not.toContain(Permission.RewardsRedeem);
    }
  });

  it('a student holds no staff permission', () => {
    const perms = resolvePermissions(Role.Student);
    for (const p of [Permission.PointsView, Permission.PointsAward, Permission.RewardsManage, Permission.RewardsApprove, Permission.StudentsRead, Permission.TestsWrite]) {
      expect(perms).not.toContain(p);
    }
  });

  it('principals and admins manage and approve rewards; teachers can only approve', () => {
    expect(resolvePermissions(Role.Principal)).toEqual(expect.arrayContaining([Permission.RewardsManage, Permission.RewardsApprove]));
    expect(resolvePermissions(Role.SchoolAdmin)).toEqual(expect.arrayContaining([Permission.RewardsManage, Permission.RewardsApprove]));
    expect(resolvePermissions(Role.Teacher)).toContain(Permission.RewardsApprove);
    expect(resolvePermissions(Role.Teacher)).not.toContain(Permission.RewardsManage);
  });

  it('smartboards get nothing about rewards', () => {
    expect(resolvePermissions(Role.Display)).toEqual([Permission.BoardView]);
  });
});
