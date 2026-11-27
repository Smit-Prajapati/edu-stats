export const Roles = {
  SuperAdmin: 'super_admin',
  Principal: 'principal',
  SchoolAdmin: 'school_admin',
  Teacher: 'teacher',
  Student: 'student',
  /** A classroom smartboard account: it only ever sees the full-screen board. */
  Display: 'display',
} as const;

export type Role = (typeof Roles)[keyof typeof Roles];

export interface AuthUser {
  id: string;
  name: string;
  email: string | null;
  username: string | null;
  role: Role;
  schoolId: string | null;
  /** The school's name (null for platform staff). */
  schoolName?: string | null;
  /** The school's current academic year ("2026-27"), or null. */
  academicYear?: string | null;
  permissions: string[];
  /** A student's own photo (thumbnail size), or null. */
  photoUrl?: string | null;
}

export interface AuthPayload {
  user: AuthUser;
  accessToken: string;
}
