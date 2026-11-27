import type { Gender } from '../../common/constants/gender';
import type { Types } from 'mongoose';
import { AppError } from '../../common/errors/AppError';
import { ErrorCode } from '../../common/errors/errorCodes';
import type { RoleValue } from '../../common/constants/roles';
import { parseObjectId } from '../../common/utils/mongo';
import { decryptSecret, encryptSecret } from '../../common/utils/secretBox';
import { ensureSchoolCode } from '../schools';
import { UserModel, createUser, fullName, generateTempPassword } from '../users';

const clean = (text: string) =>
  text
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');

/** Role letter at the start of a generated username: t for teachers, s for students, b for smartboards. */
const ROLE_PREFIX: Partial<Record<RoleValue, string>> = { teacher: 't', student: 's', display: 'b' };

/**
 * Username = role letter + "." + first name + first letter of the surname + "." + school unit number,
 * e.g. "t.rahulv.0001" (teacher) or "s.rahulv.0001" (student).
 * If taken, more surname letters are used ("t.rahulve.0001", "t.rahulver.0001", ...); only when the whole
 * surname is used and the name is still identical does a number follow ("t.rahulverma2.0001").
 */
export function pickUsername(
  prefix: string,
  firstName: string,
  lastName: string,
  schoolCode: string,
  taken: ReadonlySet<string>,
): string {
  const first = clean(firstName) || 'user';
  const surname = clean(lastName);
  const make = (name: string) => `${prefix}.${name}.${schoolCode}`;

  for (let letters = Math.min(1, surname.length); letters <= surname.length; letters++) {
    const candidate = make(first + surname.slice(0, letters));
    if (!taken.has(candidate)) return candidate;
  }
  for (let n = 2; ; n++) {
    const candidate = make(`${first}${surname}${n}`);
    if (!taken.has(candidate)) return candidate;
  }
}

export interface Credentials {
  username: string;
  password: string;
}

interface ManagedAccountInput {
  schoolId: string;
  role: RoleValue;
  firstName: string;
  middleName?: string;
  lastName: string;
  gender?: Gender | null;
}

/**
 * Creates a teacher/student account with a generated username and password.
 * The password is stored hashed (for login) AND encrypted (so principals can look it up later).
 */
export async function createManagedAccount(input: ManagedAccountInput) {
  const code = await ensureSchoolCode(input.schoolId);
  const name = fullName(input.firstName, input.middleName, input.lastName);

  for (let attempt = 0; attempt < 5; attempt++) {
    const prefix = ROLE_PREFIX[input.role] ?? 'u';
    const existing = await UserModel.find({
      username: { $regex: `^${prefix}\\.${clean(input.firstName) || 'user'}[a-z0-9]*\\.${code}$` },
    })
      .select('username')
      .lean();
    const username = pickUsername(
      prefix,
      input.firstName,
      input.lastName,
      code,
      new Set(existing.map((u) => u.username ?? '')),
    );
    const password = generateTempPassword();
    try {
      const user = await createUser({
        schoolId: input.schoolId,
        role: input.role,
        name,
        firstName: input.firstName,
        middleName: input.middleName,
        lastName: input.lastName,
        gender: input.gender,
        username,
        password,
        passwordEnc: encryptSecret(password),
      });
      return { user, credentials: { username, password } satisfies Credentials };
    } catch (err) {
      // Lost a race for the same username: pick the next free one and try again.
      if (!(err instanceof AppError && err.code === ErrorCode.Conflict)) throw err;
    }
  }
  throw AppError.conflict('Could not generate a unique username. Please try again.');
}

/**
 * Looks up the current login details of one user in the caller's school.
 * `password` is the CURRENT password (kept in step on every change); null only if it cannot be decrypted.
 */
export async function viewCredentials(schoolId: string, userId: string, roles: RoleValue[]) {
  const user = await UserModel.findOne({ _id: parseObjectId(userId, 'User'), schoolId, role: { $in: roles } }).select(
    '+passwordEnc username',
  );
  if (!user) throw AppError.notFound('User not found.');
  return {
    username: user.username ?? '',
    password: user.passwordEnc ? decryptSecret(user.passwordEnc) : null,
  };
}

export type { Types };
