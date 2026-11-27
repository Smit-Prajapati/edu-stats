import type { Types } from 'mongoose';
import { SessionModel } from './session.model';

/** Signs a user out everywhere (used when an account is deactivated or deleted). */
export async function revokeAllSessions(userId: string | Types.ObjectId): Promise<void> {
  await SessionModel.updateMany({ userId, revokedAt: null }, { revokedAt: new Date() });
}
