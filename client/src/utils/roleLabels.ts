import type { Role } from '@/types/auth';

/** How a role is named on screen. */
export const ROLE_LABELS: Record<Role, string> = {
  super_admin: 'Platform admin',
  principal: 'Principal',
  school_admin: 'School admin',
  teacher: 'Teacher',
  student: 'Student',
  display: 'Smartboard',
};
