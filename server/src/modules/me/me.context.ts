import type { Types } from 'mongoose';
import { Role } from '../../common/constants/roles';
import { AppError } from '../../common/errors/AppError';
import { findCurrentYear } from '../academic-years';
import { ClassModel } from '../classes/internal';
import { EnrollmentModel } from '../enrollments';
import { UserModel } from '../users';

/** Who the signed-in student is right now. Always built from the verified token, never from request input. */
export interface StudentContext {
  schoolId: string;
  userId: string;
  name: string;
  /** Cloudinary id of the student's own photo (turned into a `photoUrl` before it leaves the server). */
  photoPublicId?: string | null;
  yearId: Types.ObjectId | null;
  classId: Types.ObjectId | null;
  className: string;
}

/**
 * Loads the caller as a student of their own school. The account is checked on every call (not only at sign-in),
 * so a deactivated student stops seeing anything at once. A student not in a class this year still gets a context
 * (class fields empty) so their home can say so instead of failing.
 */
export async function studentContext(schoolId: string, userId: string): Promise<StudentContext> {
  const student = await UserModel.findOne({ _id: userId, schoolId, role: Role.Student, status: 'active' }).select('name photoPublicId');
  if (!student) throw AppError.forbidden('This page is only for students.');

  const year = await findCurrentYear(schoolId);
  const enrolment = year
    ? await EnrollmentModel.findOne({ schoolId, academicYearId: year._id, studentUserId: student._id, endedAt: null })
    : null;
  const cls = enrolment ? await ClassModel.findOne({ _id: enrolment.classId, schoolId }).select('name') : null;

  return {
    schoolId,
    userId,
    name: student.name,
    photoPublicId: student.photoPublicId ?? null,
    yearId: year ? year._id : null,
    classId: enrolment ? enrolment.classId : null,
    className: cls?.name ?? '',
  };
}
