import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import type { HydratedDocument } from 'mongoose';
import { AppError } from '../../common/errors/AppError';
import { resolvePermissions } from '../../common/constants/permissions';
import { Role, SCHOOL_ROLES, type RoleValue } from '../../common/constants/roles';
import { env } from '../../config/env';
import { photoUrl } from '../media';
import { findCurrentYear } from '../academic-years';
import { SchoolModel } from '../schools';
import { encryptSecret } from '../../common/utils/secretBox';
import { UserModel, hashPassword, type UserDoc } from '../users';
import { SessionModel } from './session.model';
import { generateRefreshToken, hashToken, signAccessToken } from './token.service';
import type { AuthResult, PublicUser, SessionMeta } from './auth.types';

const DAY_MS = 24 * 60 * 60 * 1000;
export const refreshTtlMs = (role?: RoleValue) =>
  (role === Role.Display ? env.DISPLAY_REFRESH_TOKEN_TTL_DAYS : env.REFRESH_TOKEN_TTL_DAYS) * DAY_MS;

// Compared against when the email is unknown, so response time does not reveal which emails exist.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 12);

type UserRecord = HydratedDocument<UserDoc>;

async function toPublicUser(user: UserRecord): Promise<PublicUser> {
  const [school, year] = user.schoolId
    ? await Promise.all([SchoolModel.findById(user.schoolId).select('name').lean(), findCurrentYear(String(user.schoolId))])
    : [null, null];
  return {
    id: user.id,
    name: user.name,
    email: user.email ?? null,
    username: user.username ?? null,
    role: user.role,
    schoolId: user.schoolId ? String(user.schoolId) : null,
    schoolName: school?.name ?? null,
    academicYear: year?.name ?? null,
    permissions: resolvePermissions(user.role, user.permissions),
    photoUrl: photoUrl(user.photoPublicId, 'thumb'),
  };
}

/**
 * Rejects inactive users and schools that are unknown, pending approval or suspended.
 * Used on login (after the password is verified, so status is never leaked to guessers) and on every refresh.
 */
async function assertAccountUsable(user: UserRecord): Promise<void> {
  if (user.status !== 'active') throw AppError.invalidCredentials();
  if ((SCHOOL_ROLES as string[]).includes(user.role)) {
    const school = await SchoolModel.findById(user.schoolId).select('status').lean();
    if (!school) throw AppError.invalidCredentials();
    if (school.status === 'pending') throw AppError.schoolPending();
    if (school.status === 'suspended') throw AppError.schoolSuspended();
  }
}

async function issueTokens(user: UserRecord, familyId: string, meta: SessionMeta): Promise<AuthResult> {
  const refreshToken = generateRefreshToken();
  const session = await SessionModel.create({
    userId: user._id,
    familyId,
    tokenHash: hashToken(refreshToken),
    expiresAt: new Date(Date.now() + refreshTtlMs(user.role)),
    userAgent: meta.userAgent.slice(0, 300),
    ip: meta.ip,
  });
  const publicUser = await toPublicUser(user);
  const accessToken = signAccessToken({
    userId: publicUser.id,
    role: publicUser.role,
    schoolId: publicUser.schoolId,
    sessionId: session.id,
    permissions: publicUser.permissions,
  });
  return { user: publicUser, accessToken, refreshToken, refreshMaxAgeMs: refreshTtlMs(user.role) };
}

/** `identifier` is an email (principals/admins) or a generated username (teachers/students). */
export async function login(identifier: string, password: string, meta: SessionMeta): Promise<AuthResult> {
  const query = identifier.includes('@') ? { email: identifier } : { username: identifier };
  const user = await UserModel.findOne(query).select('+passwordHash');
  const ok = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !ok) throw AppError.invalidCredentials();
  await assertAccountUsable(user);

  user.lastLoginAt = new Date();
  await user.save();
  return issueTokens(user, crypto.randomUUID(), meta);
}

/**
 * Rotates the refresh token. Presenting a token that was already rotated or revoked is treated
 * as theft: the entire token family is revoked and the caller must sign in again.
 */
export async function refresh(rawToken: string | undefined, meta: SessionMeta): Promise<AuthResult> {
  if (!rawToken) throw AppError.sessionExpired();

  const session = await SessionModel.findOne({ tokenHash: hashToken(rawToken) });
  if (!session || session.expiresAt.getTime() <= Date.now()) throw AppError.sessionExpired();

  if (session.revokedAt) {
    await SessionModel.updateMany({ familyId: session.familyId, revokedAt: null }, { revokedAt: new Date() });
    throw AppError.sessionExpired();
  }

  // Atomic claim: only one concurrent request can rotate this token.
  const claimed = await SessionModel.findOneAndUpdate(
    { _id: session._id, revokedAt: null },
    { revokedAt: new Date() },
  );
  if (!claimed) throw AppError.sessionExpired();

  const user = await UserModel.findById(session.userId);
  if (!user) throw AppError.sessionExpired();
  try {
    await assertAccountUsable(user);
  } catch {
    await SessionModel.updateMany({ familyId: session.familyId, revokedAt: null }, { revokedAt: new Date() });
    throw AppError.sessionExpired();
  }
  return issueTokens(user, session.familyId, meta);
}

export async function logout(rawToken: string | undefined): Promise<void> {
  if (!rawToken) return;
  const session = await SessionModel.findOne({ tokenHash: hashToken(rawToken) });
  if (!session) return;
  await SessionModel.updateMany({ familyId: session.familyId, revokedAt: null }, { revokedAt: new Date() });
}

/**
 * Changes the caller's own password. For generated (teacher/student) accounts the encrypted
 * copy that principals can view is updated too, so what they see is always the current password.
 * All OTHER sessions of the user are signed out; the current one stays.
 */
export async function changePassword(
  userId: string,
  sessionId: string,
  currentPassword: string,
  newPassword: string,
): Promise<void> {
  const user = await UserModel.findById(userId).select('+passwordHash +passwordEnc');
  if (!user || user.status !== 'active') throw AppError.sessionExpired();
  if (user.role === Role.Display) throw AppError.forbidden('A smartboard password is changed by the principal.');
  if (!(await bcrypt.compare(currentPassword, user.passwordHash))) {
    throw AppError.validation('Your current password is incorrect.', [
      { path: 'currentPassword', message: 'Your current password is incorrect.' },
    ]);
  }

  user.passwordHash = await hashPassword(newPassword);
  if (user.passwordEnc) user.passwordEnc = encryptSecret(newPassword);
  await user.save();

  const current = await SessionModel.findById(sessionId).select('familyId');
  await SessionModel.updateMany(
    { userId: user._id, revokedAt: null, ...(current ? { familyId: { $ne: current.familyId } } : {}) },
    { revokedAt: new Date() },
  );
}

export async function getCurrentUser(userId: string): Promise<PublicUser> {
  const user = await UserModel.findById(userId);
  if (!user || user.status !== 'active') throw AppError.sessionExpired();
  return toPublicUser(user);
}
