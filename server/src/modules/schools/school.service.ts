import crypto from 'node:crypto';
import { z } from 'zod';
import { Role } from '../../common/constants/roles';
import { AppError } from '../../common/errors/AppError';
import { csvQuery } from '../../common/utils/listFilters';
import { escapeRegex, skipFor, sortQuery, toMongoSort, type PageMeta } from '../../common/utils/pagination';
import { parseObjectId } from '../../common/utils/mongo';
import { GENDERS } from '../../common/constants/gender';
import { AcademicYearModel, academicYearSchema, createAcademicYear } from '../academic-years';
import { UserModel, createUser } from '../users';
import { SCHOOL_STATUSES, SchoolModel } from './school.model';
import { nextSchoolCode } from './schoolCode';

export const registerSchoolSchema = z.object({
  schoolName: z.string().trim().min(2).max(100),
  principalName: z.string().trim().min(2).max(100),
  gender: z.enum(GENDERS).nullish(),
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(10, 'Use at least 10 characters.').max(100),
  academicYear: academicYearSchema,
});
export type RegisterSchoolInput = z.infer<typeof registerSchoolSchema>;

const slugify = (name: string) =>
  name
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40) || 'school';

/**
 * Creates a PENDING school, its first principal and its first academic year.
 * Nobody from the school can sign in until a super admin approves it.
 * TODO(email): notify super admins of new registrations and the principal of the decision.
 */
export async function registerSchool(input: RegisterSchoolInput) {
  if (await UserModel.exists({ email: input.email })) {
    throw AppError.conflict('An account with this email already exists.');
  }

  const school = await SchoolModel.create({
    name: input.schoolName,
    slug: `${slugify(input.schoolName)}-${crypto.randomBytes(2).toString('hex')}`,
    code: await nextSchoolCode(),
    status: 'pending',
  });

  try {
    await createUser({
      schoolId: school._id,
      role: Role.Principal,
      name: input.principalName,
      firstName: input.principalName,
      gender: input.gender ?? null,
      email: input.email,
      password: input.password,
    });
    await createAcademicYear(school._id, input.academicYear);
  } catch (err) {
    await Promise.all([
      SchoolModel.deleteOne({ _id: school._id }),
      UserModel.deleteMany({ schoolId: school._id }),
      AcademicYearModel.deleteMany({ schoolId: school._id }),
    ]);
    throw err;
  }
}

// ── Platform administration (super admin) ───────────────────────────────────

export const schoolListQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
  search: z.string().trim().max(100).optional(),
  /** Comma-separated statuses; missing = every status. */
  status: csvQuery(z.enum(SCHOOL_STATUSES)),
  ...sortQuery(['name', 'createdAt', 'status'] as const).shape,
});

export const schoolStatusSchema = z.object({ status: z.enum(['active', 'suspended']) });

/** Registered schools with their principal. Batched: two queries regardless of page size. */
export async function listSchools({ page, pageSize, search, status, sort, order }: z.infer<typeof schoolListQuery>) {
  const filter = {
    ...(status?.length ? { status: { $in: status } } : {}),
    ...(search ? { name: { $regex: escapeRegex(search), $options: 'i' } } : {}),
  };
  const [schools, total] = await Promise.all([
    SchoolModel.find(filter)
      .sort(sort ? toMongoSort(sort, order, 'createdAt') : { createdAt: -1 })
      .collation({ locale: 'en' })
      .skip(skipFor(page, pageSize))
      .limit(pageSize),
    SchoolModel.countDocuments(filter),
  ]);
  const principals = await UserModel.find({
    schoolId: { $in: schools.map((s) => s._id) },
    role: Role.Principal,
  }).sort({ createdAt: 1 });
  const principalBySchool = new Map<string, (typeof principals)[number]>();
  for (const p of principals) if (!principalBySchool.has(String(p.schoolId))) principalBySchool.set(String(p.schoolId), p);

  const meta: PageMeta = { page, pageSize, total };
  return {
    data: schools.map((s) => {
      const principal = principalBySchool.get(s.id as string);
      return {
        id: s.id as string,
        name: s.name,
        status: s.status,
        createdAt: s.createdAt,
        principal: principal ? { name: principal.name, email: principal.email } : null,
      };
    }),
    meta,
  };
}

/** Approve (pending/suspended → active) or suspend (pending/active → suspended). */
export async function setSchoolStatus(id: string, status: 'active' | 'suspended') {
  const school = await SchoolModel.findById(parseObjectId(id, 'School'));
  if (!school) throw AppError.notFound('School not found.');
  school.status = status;
  await school.save();
  return { id: school.id as string, name: school.name, status: school.status };
}
