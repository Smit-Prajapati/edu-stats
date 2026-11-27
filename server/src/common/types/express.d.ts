import type { RoleValue } from '../constants/roles';

export interface AuthContext {
  userId: string;
  role: RoleValue;
  /** null only for platform-level users (super admin). */
  schoolId: string | null;
  sessionId: string;
  permissions: string[];
}

declare global {
  namespace Express {
    interface Request {
      auth?: AuthContext;
    }
  }
}
