import jwt from 'jsonwebtoken';
import { describe, expect, it } from 'vitest';
import { ErrorCode } from '../../common/errors/errorCodes';
import { generateRefreshToken, hashToken, signAccessToken, verifyAccessToken } from './token.service';

const ctx = {
  userId: '64b000000000000000000001',
  role: 'teacher' as const,
  schoolId: '64b000000000000000000002',
  sessionId: 'sess-1',
  permissions: ['tests:write'],
};

describe('access tokens', () => {
  it('round-trips the auth context', () => {
    expect(verifyAccessToken(signAccessToken(ctx))).toEqual(ctx);
  });

  it('reports an expired token as TOKEN_EXPIRED so the client can refresh', () => {
    const expired = jwt.sign({ role: 'teacher', sid: 's' }, process.env.JWT_ACCESS_SECRET!, {
      subject: ctx.userId,
      expiresIn: -10,
    });
    expect(() => verifyAccessToken(expired)).toThrowError(expect.objectContaining({ code: ErrorCode.TokenExpired }));
  });

  it('reports a tampered token as SESSION_EXPIRED so the client logs out', () => {
    const forged = jwt.sign({ role: 'super_admin', sid: 's' }, 'some-other-secret-some-other-secret!!', {
      subject: ctx.userId,
    });
    expect(() => verifyAccessToken(forged)).toThrowError(expect.objectContaining({ code: ErrorCode.SessionExpired }));
  });
});

describe('refresh tokens', () => {
  it('generates unique opaque tokens and hashes deterministically', () => {
    const a = generateRefreshToken();
    expect(a).not.toBe(generateRefreshToken());
    expect(hashToken(a)).toBe(hashToken(a));
    expect(hashToken(a)).not.toContain(a);
  });
});
