export const Role = {
  SuperAdmin: 'super_admin',
  Principal: 'principal',
  SchoolAdmin: 'school_admin',
  Teacher: 'teacher',
  Student: 'student',
  /** A classroom smartboard account: can only read the board data of its own classes. */
  Display: 'display',
} as const;

export type RoleValue = (typeof Role)[keyof typeof Role];
export const ALL_ROLES = Object.values(Role) as RoleValue[];

/** Roles that belong to a school and therefore must carry a schoolId. */
export const SCHOOL_ROLES: RoleValue[] = [Role.Principal, Role.SchoolAdmin, Role.Teacher, Role.Student, Role.Display];
