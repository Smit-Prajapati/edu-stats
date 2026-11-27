/**
 * One-off bootstrap: creates the first platform Super Admin.
 * Usage: SUPER_ADMIN_EMAIL=... SUPER_ADMIN_PASSWORD=... npm run seed:super-admin
 * Credentials come from the environment so they never land in shell history or the repo.
 */
import bcrypt from 'bcryptjs';
import { connectDatabase, disconnectDatabase } from '../database/connect';
import { Role } from '../common/constants/roles';
import { UserModel } from '../modules/users';

async function main() {
  const email = process.env.SUPER_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.SUPER_ADMIN_PASSWORD;
  if (!email || !password || password.length < 12) {
    throw new Error('Set SUPER_ADMIN_EMAIL and SUPER_ADMIN_PASSWORD (min 12 characters).');
  }

  await connectDatabase();
  if (await UserModel.exists({ email })) {
    console.log('A user with that email already exists. Nothing changed.');
    return;
  }
  await UserModel.create({
    email,
    name: 'Platform Admin',
    role: Role.SuperAdmin,
    passwordHash: await bcrypt.hash(password, 12),
    emailVerifiedAt: new Date(),
  });
  console.log('Super admin created.');
}

main()
  .catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(() => disconnectDatabase());
