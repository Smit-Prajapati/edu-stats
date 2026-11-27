import { z } from 'zod';
import { Role } from '../../common/constants/roles';
import { parseObjectId } from '../../common/utils/mongo';
import { AppError } from '../../common/errors/AppError';
import { GENDERS } from '../../common/constants/gender';
import { csvQuery, GENDER_FILTERS, genderClause, PERSON_STATUSES, personStatusClause } from '../../common/utils/listFilters';
import { paginationSchema, searchAny, skipFor, sortQuery, toMongoSort, type PageMeta } from '../../common/utils/pagination';
import { createManagedAccount, viewCredentials } from '../credentials';
import type { QueryFilter } from 'mongoose';
import { recordAudit } from '../audit/audit.service';
import { UserModel, fullName, type UserDoc } from '../users';

export const teacherSchema = z.object({
  firstName: z.string().trim().min(1, 'Enter the first name.').max(50),
  lastName: z.string().trim().min(1, 'Enter the last name.').max(50),
  /** Optional; null clears it. */
  gender: z.enum(GENDERS).nullish(),
});
export type TeacherInput = z.infer<typeof teacherSchema>;

export const teacherListQuery = paginationSchema.extend({
  /** Comma-separated: "active", "inactive" or both. Missing = everyone. */
  status: csvQuery(z.enum(PERSON_STATUSES)),
  /** Comma-separated: "male", "female", "other", "unspecified". Missing = everyone. */
  gender: csvQuery(z.enum(GENDER_FILTERS)),
  ...sortQuery(['name', 'username', 'gender'] as const).shape,
});

export async function listTeachers(schoolId: string, query: z.infer<typeof teacherListQuery>) {
  const { page, pageSize, search, status, gender, sort, order } = query;
  const filter: QueryFilter<UserDoc> = {
    schoolId,
    role: Role.Teacher,
    ...(personStatusClause(status) && { status: personStatusClause(status) }),
    ...(genderClause(gender) && { gender: genderClause(gender) }),
    ...(search ? searchAny(['name', 'username'], search) : {}),
  };
  const [teachers, total] = await Promise.all([
    UserModel.find(filter)
      .sort(toMongoSort(sort, order, 'name'))
      .collation({ locale: 'en' })
      .skip(skipFor(page, pageSize))
      .limit(pageSize),
    UserModel.countDocuments(filter),
  ]);
  const meta: PageMeta = { page, pageSize, total };
  return {
    data: teachers.map((t) => ({
      id: t.id as string,
      name: t.name,
      firstName: t.firstName,
      lastName: t.lastName,
      gender: t.gender ?? null,
      username: t.username ?? '',
      status: t.status,
    })),
    meta,
  };
}

/** Teachers are listed in full (id + name) for pickers such as "class teacher". Capped: schools have few teachers. */
export async function listTeacherOptions(schoolId: string) {
  const teachers = await UserModel.find({ schoolId, role: Role.Teacher, status: 'active' }).sort({ name: 1 }).limit(200);
  return teachers.map((t) => ({ id: t.id as string, name: t.name }));
}

export async function createTeacher(schoolId: string, input: TeacherInput) {
  const { user, credentials } = await createManagedAccount({ schoolId, role: Role.Teacher, ...input });
  return {
    teacher: { id: user.id as string, name: user.name, username: credentials.username, status: user.status, gender: user.gender ?? null },
    credentials,
  };
}

export const teacherCredentials = (schoolId: string, id: string) => viewCredentials(schoolId, id, [Role.Teacher]);

export const countTeachers = (schoolId: string) =>
  UserModel.countDocuments({ schoolId, role: Role.Teacher, status: 'active' });

/**
 * Edit a teacher's name. The username and password stay as they are (people keep signing in the same way);
 * the new name shows everywhere the teacher is listed because those lists read it from the account.
 */
export async function updateTeacher(schoolId: string, actorId: string, userId: string, input: TeacherInput) {
  const teacher = await UserModel.findOne({ _id: parseObjectId(userId, 'Teacher'), schoolId, role: Role.Teacher });
  if (!teacher) throw AppError.notFound('Teacher not found.');
  if (teacher.status !== 'active') throw AppError.conflict('Reactivate this teacher before editing them.');
  teacher.firstName = input.firstName;
  teacher.lastName = input.lastName;
  if (input.gender !== undefined) teacher.gender = input.gender;
  teacher.name = fullName(input.firstName, undefined, input.lastName);
  await teacher.save();
  await recordAudit({
    schoolId,
    actorId,
    action: 'teacher.updated',
    targetType: 'user',
    targetId: teacher._id,
    summary: `Edited teacher ${teacher.username ?? teacher.name}`,
  });
  return { id: teacher.id as string, name: teacher.name, username: teacher.username ?? '', status: teacher.status, gender: teacher.gender ?? null };
}
