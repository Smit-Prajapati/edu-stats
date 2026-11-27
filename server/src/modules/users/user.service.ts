import type { Gender } from '../../common/constants/gender';
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import type { Types } from 'mongoose';
import { AppError } from '../../common/errors/AppError';
import type { RoleValue } from '../../common/constants/roles';
import { isDuplicateKeyError } from '../../common/utils/mongo';
import { UserModel } from './user.model';

// No look-alike characters (0/O, 1/l/I) so credentials are easy to read out.
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';

export function generateTempPassword(length = 10): string {
  let out = '';
  for (let i = 0; i < length; i++) out += ALPHABET[crypto.randomInt(ALPHABET.length)];
  return out;
}

export const hashPassword = (password: string) => bcrypt.hash(password, 12);

export interface CreateUserInput {
  schoolId: Types.ObjectId | string | null;
  role: RoleValue;
  /** Display name. */
  name: string;
  firstName?: string;
  middleName?: string;
  lastName?: string;
  gender?: Gender | null;
  email?: string;
  username?: string;
  password: string;
  passwordEnc?: string;
}

export async function createUser(input: CreateUserInput) {
  try {
    return await UserModel.create({
      schoolId: input.schoolId,
      role: input.role,
      name: input.name,
      firstName: input.firstName ?? '',
      middleName: input.middleName ?? '',
      lastName: input.lastName ?? '',
      gender: input.gender ?? null,
      email: input.email?.toLowerCase(),
      username: input.username?.toLowerCase(),
      passwordHash: await hashPassword(input.password),
      passwordEnc: input.passwordEnc ?? null,
    });
  } catch (err) {
    if (isDuplicateKeyError(err)) throw AppError.conflict('An account with these details already exists.');
    throw err;
  }
}

/** "First Middle Last" with empty parts skipped. */
export const fullName = (first: string, middle: string | undefined, last: string) =>
  [first, middle, last].map((p) => p?.trim()).filter(Boolean).join(' ');
