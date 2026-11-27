import { z } from 'zod';
import { AppError } from '../../common/errors/AppError';
import { Role } from '../../common/constants/roles';
import { GENDERS } from '../../common/constants/gender';
import { csvQuery, GENDER_FILTERS, genderClause, PERSON_STATUSES, personStatusClause } from '../../common/utils/listFilters';
import { paginationSchema, searchAny, skipFor, sortQuery, toMongoSort, type PageMeta } from '../../common/utils/pagination';
import { objectIdString, parseObjectId } from '../../common/utils/mongo';
import { resolveYear } from '../academic-years';
import { ClassModel, findClassForSchool } from '../classes/internal';
import { recordAudit } from '../audit/audit.service';
import { createManagedAccount, viewCredentials } from '../credentials';
import { EnrollmentModel } from '../enrollments';
import { photoUrl } from '../media';
import { UserModel, fullName } from '../users';

export const studentSchema = z.object({
  firstName: z.string().trim().min(1, 'Enter the first name.').max(50),
  middleName: z.string().trim().max(50).optional(),
  lastName: z.string().trim().min(1, 'Enter the last name.').max(50),
  rollNumber: z.string().trim().max(20).optional(),
  classId: z.string().regex(objectIdString, 'Choose a class.'),
  /** Optional; null clears it. */
  gender: z.enum(GENDERS).nullish(),
});
export type StudentInput = z.infer<typeof studentSchema>;

export const studentListQuery = paginationSchema.extend({
  /** Comma-separated class ids. Missing = every class. */
  classIds: csvQuery(z.string().regex(objectIdString)),
  /** Comma-separated: "active", "inactive" or both. Missing = everyone. */
  status: csvQuery(z.enum(PERSON_STATUSES)),
  /** Comma-separated: "male", "female", "other", "unspecified". Missing = everyone. */
  gender: csvQuery(z.enum(GENDER_FILTERS)),
  ...sortQuery(['name', 'username', 'gender'] as const).shape,
});

/** Creates the student account (generated username + password) and enrols them in the class's year. */
export async function createStudent(schoolId: string, input: StudentInput) {
  const cls = await findClassForSchool(schoolId, input.classId);
  if (!cls) throw AppError.notFound('Class not found.');

  const { user, credentials } = await createManagedAccount({
    schoolId,
    role: Role.Student,
    firstName: input.firstName,
    middleName: input.middleName,
    lastName: input.lastName,
    gender: input.gender,
  });

  try {
    await EnrollmentModel.create({
      schoolId,
      studentUserId: user._id,
      academicYearId: cls.academicYearId,
      classId: cls._id,
      rollNumber: input.rollNumber ?? '',
    });
  } catch (err) {
    await UserModel.deleteOne({ _id: user._id }); // no half-created students
    throw err;
  }

  return {
    student: {
      id: user.id as string,
      name: user.name,
      username: credentials.username,
      rollNumber: input.rollNumber ?? '',
      classId: cls.id as string,
      className: cls.name,
      gender: user.gender ?? null,
    },
    credentials,
  };
}

/** Lists students for the current academic year with their class. Batched queries, no N+1. */
export async function listStudents(
  schoolId: string,
  { page, pageSize, search, classIds, status, gender, sort, order }: z.infer<typeof studentListQuery>,
) {
  const year = await resolveYear(schoolId);

  const userFilter: Record<string, unknown> = {
    schoolId,
    role: Role.Student,
    ...(personStatusClause(status) && { status: personStatusClause(status) }),
    ...(genderClause(gender) && { gender: genderClause(gender) }),
  };
  if (search) Object.assign(userFilter, searchAny(['name', 'username'], search));
  if (classIds && classIds.length > 0) {
    const inClass = await EnrollmentModel.find({ schoolId, academicYearId: year._id, classId: { $in: classIds } }).select('studentUserId');
    userFilter._id = { $in: inClass.map((e) => e.studentUserId) };
  }

  const [users, total] = await Promise.all([
    UserModel.find(userFilter)
      .sort(toMongoSort(sort, order, 'name'))
      .collation({ locale: 'en' })
      .skip(skipFor(page, pageSize))
      .limit(pageSize),
    UserModel.countDocuments(userFilter),
  ]);

  const enrollments = await EnrollmentModel.find({
    schoolId,
    academicYearId: year._id,
    studentUserId: { $in: users.map((u) => u._id) },
  });
  const classes = await ClassModel.find({ schoolId, _id: { $in: enrollments.map((e) => e.classId) } });

  const enrollmentByUser = new Map(enrollments.map((e) => [String(e.studentUserId), e]));
  const classById = new Map(classes.map((c) => [c.id as string, c]));

  const meta: PageMeta = { page, pageSize, total };
  return {
    data: users.map((u) => {
      const enrollment = enrollmentByUser.get(u.id as string);
      const cls = enrollment ? classById.get(String(enrollment.classId)) : undefined;
      return {
        id: u.id as string,
        name: u.name,
        firstName: u.firstName,
        middleName: u.middleName,
        lastName: u.lastName,
        gender: u.gender ?? null,
        username: u.username ?? '',
        rollNumber: enrollment?.rollNumber ?? '',
        classId: cls?.id ?? null,
        className: cls?.name ?? null,
        status: u.status,
        photoUrl: photoUrl(u.photoPublicId, 'thumb'),
      };
    }),
    meta,
  };
}

export const studentCredentials = (schoolId: string, id: string) => viewCredentials(schoolId, id, [Role.Student]);

export const countStudents = (schoolId: string) =>
  UserModel.countDocuments({ schoolId, role: Role.Student, status: 'active' });

/**
 * Edit a student: names, roll number and class. The username and password never change when the name does
 * (people keep signing in the same way). Moving class changes this year's enrolment only; history is untouched.
 */
export async function updateStudent(schoolId: string, actorId: string, userId: string, input: StudentInput) {
  const student = await UserModel.findOne({ _id: parseObjectId(userId, 'Student'), schoolId, role: Role.Student });
  if (!student) throw AppError.notFound('Student not found.');
  if (student.status !== 'active') throw AppError.conflict('Reactivate this student before editing them.');
  const cls = await findClassForSchool(schoolId, input.classId);
  if (!cls) throw AppError.notFound('Class not found.');

  const before = await EnrollmentModel.findOne({ schoolId, studentUserId: student._id, academicYearId: cls.academicYearId });
  student.firstName = input.firstName;
  student.middleName = input.middleName ?? '';
  student.lastName = input.lastName;
  if (input.gender !== undefined) student.gender = input.gender;
  student.name = fullName(input.firstName, input.middleName, input.lastName);
  await student.save();
  await EnrollmentModel.findOneAndUpdate(
    { schoolId, studentUserId: student._id, academicYearId: cls.academicYearId },
    { $set: { classId: cls._id, rollNumber: input.rollNumber ?? '', endedAt: null } },
    { upsert: true },
  );
  await recordAudit({
    schoolId,
    actorId,
    action: 'student.updated',
    targetType: 'user',
    targetId: student._id,
    summary: `Edited student ${student.username ?? student.name}`,
    details: { classChanged: before ? String(before.classId) !== String(cls._id) : true },
  });
  return {
    id: student.id as string,
    name: student.name,
    username: student.username ?? '',
    rollNumber: input.rollNumber ?? '',
    classId: cls.id as string,
    className: cls.name,
    status: student.status,
    gender: student.gender ?? null,
    photoUrl: photoUrl(student.photoPublicId, 'thumb'),
  };
}
