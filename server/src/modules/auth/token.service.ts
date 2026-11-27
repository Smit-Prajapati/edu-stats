import crypto from 'node:crypto';
import jwt, { type JwtPayload } from 'jsonwebtoken';
import { AppError } from '../../common/errors/AppError';
import type { RoleValue } from '../../common/constants/roles';
import type { AuthContext } from '../../common/types/express';
import { env } from '../../config/env';

interface AccessClaims extends JwtPayload {
  role: RoleValue;
  schoolId: string | null;
  sid: string;
  perms: string[];
}

export function signAccessToken(ctx: AuthContext): string {
  const claims = { role: ctx.role, schoolId: ctx.schoolId, sid: ctx.sessionId, perms: ctx.permissions };
  return jwt.sign(claims, env.JWT_ACCESS_SECRET, {
    subject: ctx.userId,
    expiresIn: env.ACCESS_TOKEN_TTL_SECONDS,
    algorithm: 'HS256',
  });
}

/** Throws TokenExpired (client may refresh) or SessionExpired (client must log out). */
export function verifyAccessToken(token: string): AuthContext {
  try {
    const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET, { algorithms: ['HS256'] }) as AccessClaims;
    if (!decoded.sub) throw AppError.sessionExpired();
    return {
      userId: decoded.sub,
      role: decoded.role,
      schoolId: decoded.schoolId ?? null,
      sessionId: decoded.sid,
      permissions: decoded.perms ?? [],
    };
  } catch (err) {
    if (err instanceof AppError) throw err;
    if (err instanceof jwt.TokenExpiredError) throw AppError.tokenExpired();
    throw AppError.sessionExpired();
  }
}

/** Refresh tokens are opaque random strings; only their SHA-256 hash is stored. */
export function generateRefreshToken(): string {
  return crypto.randomBytes(48).toString('base64url');
}

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}
