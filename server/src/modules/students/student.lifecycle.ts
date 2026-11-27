import type { Types } from 'mongoose';
import { z } from 'zod';
import { Role } from '../../common/constants/roles';
import { AppError } from '../../common/errors/AppError';
import { objectIdString, parseObjectId } from '../../common/utils/mongo';
import { revokeAllSessions } from '../auth';
import { recordAudit } from '../audit';
import { findClassForSchool } from '../classes/internal';
import { EnrollmentModel } from '../enrollments';
import { belongsToSchool, destroyAsset } from '../media';
import { PointTransactionModel, StudentAchievementModel } from '../points';
import { RedemptionModel } from '../rewards';
import { ResultModel } from '../tests';
import { UserModel } from '../users';

export const deactivateStudentSchema = z.object({
  reason: z.enum(['left_school', 'transferred', 'other']),
  note: z.string().trim().max(200).optional(),
});
export type DeactivateStudentInput = z.infer<typeof deactivateStudentSchema>;

export const reactivateStudentSchema = z.object({ classId: z.string().regex(objectIdString, 'Choose a class.') });

const REASON_TEXT = { left_school: 'Left school', transferred: 'Transferred', other: 'Other' } as const;

async function loadStudent(schoolId: string, userId: string) {
  const student = await UserModel.findOne({ _id: parseObjectId(userId, 'Student'), schoolId, role: Role.Student });
  if (!student) throw AppError.notFound('Student not found.');
  return student;
}

/** Anything that would be lost or left dangling if the student were erased: results, points, achievements, rewards. */
async function hasHistory(schoolId: string, studentId: Types.ObjectId) {
  const filter = { schoolId, studentUserId: studentId };
  const found = await Promise.all([
    ResultModel.exists(filter),
    PointTransactionModel.exists(filter),
    StudentAchievementModel.exists(filter),
    RedemptionModel.exists(filter),
  ]);
  return found.some(Boolean);
}

export async function studentImpact(schoolId: string, userId: string) {
  const student = await loadStudent(schoolId, userId);
  return { isActive: student.status === 'active', canDelete: !(await hasHistory(schoolId, student._id)) };
}

export async function deactivateStudent(schoolId: string, actorId: string, userId: string, input: DeactivateStudentInput) {
  const student = await loadStudent(schoolId, userId);
  if (student.status !== 'active') throw AppError.conflict('This student is already inactive.');
  student.status = 'inactive';
  await student.save();
  await EnrollmentModel.updateMany({ schoolId, studentUserId: student._id, endedAt: null }, { endedAt: new Date() });
  await revokeAllSessions(student._id);
  await recordAudit({
    schoolId,
    actorId,
    action: 'student.deactivated',
    targetType: 'user',
    targetId: student._id,
    summary: `Deactivated student ${student.username ?? student.name}`,
    reason: [REASON_TEXT[input.reason], input.note].filter(Boolean).join(': '),
  });
  return { id: student.id as string, status: student.status };
}

/** Brings the student back and enrols them in the chosen class for that class's academic year. */
export async function reactivateStudent(schoolId: string, actorId: string, userId: string, classId: string) {
  const student = await loadStudent(schoolId, userId);
  const cls = await findClassForSchool(schoolId, classId);
  if (!cls) throw AppError.notFound('Class not found.');
  await EnrollmentModel.findOneAndUpdate(
    { schoolId, studentUserId: student._id, academicYearId: cls.academicYearId },
    { $set: { classId: cls._id, endedAt: null }, $setOnInsert: { rollNumber: '' } },
    { upsert: true },
  );
  student.status = 'active';
  await student.save();
  await recordAudit({
    schoolId,
    actorId,
    action: 'student.reactivated',
    targetType: 'user',
    targetId: student._id,
    summary: `Reactivated student ${student.username ?? student.name} in ${cls.name}`,
  });
  return { id: student.id as string, status: student.status };
}

/** Permanent removal: only when the student has no results at all (e.g. added by mistake). */
export async function deleteStudent(schoolId: string, actorId: string, userId: string, confirmUsername: string) {
  const student = await loadStudent(schoolId, userId);
  if (await hasHistory(schoolId, student._id)) {
    throw AppError.conflict('This student has results, points or rewards on record. Deactivate instead.');
  }
  if ((student.username ?? '') !== confirmUsername.trim().toLowerCase()) {
    throw AppError.validation('Type the username exactly to confirm.');
  }
  await revokeAllSessions(student._id);
  await EnrollmentModel.deleteMany({ schoolId, studentUserId: student._id });
  await UserModel.deleteOne({ _id: student._id, schoolId });
  // A deactivated student keeps their photo (they may come back); a deleted one takes it with them.
  if (student.photoPublicId && belongsToSchool(schoolId, student.photoPublicId)) await destroyAsset(student.photoPublicId);
  await recordAudit({
    schoolId,
    actorId,
    action: 'student.deleted',
    targetType: 'user',
    targetId: student._id,
    summary: `Deleted student ${student.username ?? student.name}`,
  });
}
