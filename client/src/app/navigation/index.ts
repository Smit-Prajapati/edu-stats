import { Roles, type Role } from '@/types/auth';
import { adminNavigation } from './adminNavigation';
import { studentNavigation } from './studentNavigation';
import { superAdminNavigation } from './superAdminNavigation';
import { teacherNavigation } from './teacherNavigation';
import type { NavItem } from './types';

/** Navigation is a convenience only. Authorization is enforced by the API. */
export function getNavigationForRole(role: Role, permissions: readonly string[] = []): NavItem[] {
  const items = baseNavigation(role);
  return items.filter((item) => !item.permission || permissions.includes(item.permission));
}

function baseNavigation(role: Role): NavItem[] {
  switch (role) {
    case Roles.SuperAdmin:
      return superAdminNavigation;
    case Roles.Teacher:
      return teacherNavigation;
    case Roles.Display:
      return []; // a smartboard has no navigation: it only shows the board
    case Roles.Student:
      return studentNavigation;
    default:
      return adminNavigation;
  }
}

export { STUDENT_PATHS } from './studentNavigation';
export type { NavItem } from './types';
