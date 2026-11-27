import type { RoleValue } from '../../common/constants/roles';

export interface PublicUser {
  id: string;
  name: string;
  email: string | null;
  username: string | null;
  role: RoleValue;
  schoolId: string | null;
  /** The school's name, shown in the top bar. null for platform staff. */
  schoolName: string | null;
  /** The name of the school's current academic year ("2026-27"), shown beside the school name. null if none. */
  academicYear: string | null;
  permissions: string[];
  /** The student's own photo at thumbnail size, or null (initials are shown instead). */
  photoUrl: string | null;
}

export interface SessionMeta {
  userAgent: string;
  ip: string;
}

export interface AuthResult {
  user: PublicUser;
  accessToken: string;
  /** Raw refresh token: goes into the HTTP-only cookie, never into the JSON body. */
  refreshToken: string;
  /** How long the refresh cookie lives (longer for smartboard accounts). */
  refreshMaxAgeMs: number;
}
