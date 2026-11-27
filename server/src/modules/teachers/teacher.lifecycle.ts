import { z } from 'zod';
import { Role } from '../../common/constants/roles';
import { AppError } from '../../common/errors/AppError';
import { objectIdString, parseObjectId } from '../../common/utils/mongo';
import { resolveYear } from '../academic-years';
import { revokeAllSessions } from '../auth';
import { recordAudit } from '../audit';
import { ClassModel, ClassSubjectModel } from '../classes/internal';
import { SubjectModel } from '../subjects';
import { ResultModel, TestModel } from '../tests';
import { UserModel } from '../users';

const id = z.string().regex(objectIdString, 'Invalid id.');

export const deactivateTeacherSchema = z.object({
  /** One replacement class teacher for every class this teacher leads (required). */
  classTeachers: z.array(z.object({ classId: id, teacherId: id })).default([]),
  /** Replacement subject teachers. A subject left out is unassigned from that class (add it back later). */
  subjects: z.array(z.object({ assignmentId: id, teacherId: id })).default([]),
});
export type DeactivateTeacherInput = z.infer<typeof deactivateTeacherSchema>;

export const confirmUsernameSchema = z.object({ username: z.string().trim().min(1, 'Type the username to confirm.') });

async function loadTeacher(schoolId: string, userId: string) {
  const teacher = await UserModel.findOne({ _id: parseObjectId(userId, 'Teacher'), schoolId, role: Role.Teacher });
  if (!teacher) throw AppError.notFound('Teacher not found.');
  return teacher;
}

/** True when nothing in the school refers to this teacher, i.e. it was a mistake and can be removed. */
async function hasNoHistory(schoolId: string, teacherId: string) {
  const [classes, assignments, tests, entered] = await Promise.all([
    ClassModel.exists({ schoolId, classTeacherId: teacherId }),
    ClassSubjectModel.exists({ schoolId, teacherId }),
    TestModel.exists({ schoolId, teacherId }),
    ResultModel.exists({ schoolId, enteredBy: teacherId }),
  ]);
  return !classes && !assignments && !tests && !entered;
}

/** What would be affected if this teacher left: shown in the confirmation dialog. */
export async function teacherImpact(schoolId: string, userId: string) {
  const teacher = await loadTeacher(schoolId, userId);
  const year = await resolveYear(schoolId);
  const [led, assignments, draftTests, canDelete] = await Promise.all([
    ClassModel.find({ schoolId, academicYearId: year._id, classTeacherId: teacher._id }).sort({ name: 1 }),
    ClassSubjectModel.find({ schoolId, academicYearId: year._id, teacherId: teacher._id }),
    TestModel.countDocuments({ schoolId, teacherId: teacher._id, status: 'draft' }),
    hasNoHistory(schoolId, teacher.id as string),
  ]);
  const [classes, subjects] = await Promise.all([
    ClassModel.find({ schoolId, _id: { $in: assignments.map((a) => a.classId) } }).select('name'),
    SubjectModel.find({ schoolId, _id: { $in: assignments.map((a) => a.subjectId) } }).select('name'),
  ]);
  const className = new Map(classes.map((c) => [c.id as string, c.name]));
  const subjectName = new Map(subjects.map((s) => [s.id as string, s.name]));
  return {
    isActive: teacher.status === 'active',
    classTeacherOf: led.map((c) => ({ classId: c.id as string, className: c.name })),
    subjects: assignments
      .map((a) => ({
        assignmentId: a.id as string,
        className: className.get(String(a.classId)) ?? '',
        subjectName: subjectName.get(String(a.subjectId)) ?? '',
      }))
      .sort((a, b) => a.className.localeCompare(b.className, undefined, { numeric: true })),
    draftTests,
    canDelete,
  };
}

async function requireReplacement(schoolId: string, teacherId: string, leaving: string) {
  if (teacherId === leaving) throw AppError.validation('Choose a different teacher as the replacement.');
  const t = await UserModel.findOne({ _id: parseObjectId(teacherId, 'Teacher'), schoolId, role: Role.Teacher, status: 'active' });
  if (!t) throw AppError.validation('A chosen replacement teacher is not available.');
  return t;
}

export async function deactivateTeacher(schoolId: string, actorId: string, userId: string, input: DeactivateTeacherInput) {
  const teacher = await loadTeacher(schoolId, userId);
  if (teacher.status !== 'active') throw AppError.conflict('This teacher is already inactive.');
  const year = await resolveYear(schoolId);

  const led = await ClassModel.find({ schoolId, academicYearId: year._id, classTeacherId: teacher._id });
  const assignments = await ClassSubjectModel.find({ schoolId, academicYearId: year._id, teacherId: teacher._id });

  // 1) Validate everything before changing anything.
  const classRepl = new Map(input.classTeachers.map((r) => [r.classId, r.teacherId]));
  for (const c of led) {
    if (!classRepl.get(c.id as string)) {
      throw AppError.validation(`Choose a new class teacher for ${c.name} first.`, [
        { path: 'classTeachers', message: `Class ${c.name} needs a class teacher.` },
      ]);
    }
  }
  const myAssignmentIds = new Set(assignments.map((a) => a.id as string));
  const subjectRepl = new Map<string, string>();
  for (const r of input.subjects) {
    if (myAssignmentIds.has(r.assignmentId)) subjectRepl.set(r.assignmentId, r.teacherId);
  }
  const wanted = new Set([...classRepl.values(), ...subjectRepl.values()]);
  for (const t of wanted) await requireReplacement(schoolId, t, teacher.id as string);

  // 2) Apply.
  for (const c of led) {
    await ClassModel.updateOne({ _id: c._id, schoolId }, { classTeacherId: parseObjectId(classRepl.get(c.id as string)!, 'Teacher') });
  }
  const newClassTeacher = new Map(led.map((c) => [c.id as string, classRepl.get(c.id as string)!]));

  const subjectOwnerByKey = new Map<string, string>(); // classId:subjectId -> new teacher
  let unassigned = 0;
  for (const a of assignments) {
    const to = subjectRepl.get(a.id as string);
    if (to) {
      await ClassSubjectModel.updateOne({ _id: a._id, schoolId }, { teacherId: parseObjectId(to, 'Teacher') });
      subjectOwnerByKey.set(`${a.classId}:${a.subjectId}`, to);
    } else {
      await ClassSubjectModel.deleteOne({ _id: a._id, schoolId });
      unassigned += 1;
    }
  }

  // Draft tests move to the new subject teacher, otherwise to the class's class teacher.
  const drafts = await TestModel.find({ schoolId, teacherId: teacher._id, status: 'draft' });
  const draftClasses = await ClassModel.find({ schoolId, _id: { $in: drafts.map((d) => d.classId) } }).select('classTeacherId');
  const classTeacherOf = new Map(
    draftClasses.map((c) => [c.id as string, newClassTeacher.get(c.id as string) ?? String(c.classTeacherId)]),
  );
  let movedDrafts = 0;
  for (const d of drafts) {
    const to = subjectOwnerByKey.get(`${d.classId}:${d.subjectId}`) ?? classTeacherOf.get(String(d.classId));
    if (to && to !== (teacher.id as string)) {
      await TestModel.updateOne({ _id: d._id, schoolId }, { teacherId: parseObjectId(to, 'Teacher') });
      movedDrafts += 1;
    }
  }

  teacher.status = 'inactive';
  await teacher.save();
  await revokeAllSessions(teacher._id);
  await recordAudit({
    schoolId,
    actorId,
    action: 'teacher.deactivated',
    targetType: 'user',
    targetId: teacher._id,
    summary: `Deactivated teacher ${teacher.username ?? teacher.name}`,
    details: { classesReassigned: led.length, subjectsReassigned: subjectRepl.size, subjectsUnassigned: unassigned, draftTestsMoved: movedDrafts },
  });
  return { id: teacher.id as string, status: teacher.status };
}

export async function reactivateTeacher(schoolId: string, actorId: string, userId: string) {
  const teacher = await loadTeacher(schoolId, userId);
  if (teacher.status === 'active') return { id: teacher.id as string, status: teacher.status };
  teacher.status = 'active';
  await teacher.save();
  await recordAudit({
    schoolId,
    actorId,
    action: 'teacher.reactivated',
    targetType: 'user',
    targetId: teacher._id,
    summary: `Reactivated teacher ${teacher.username ?? teacher.name}`,
  });
  return { id: teacher.id as string, status: teacher.status };
}

/** Permanent removal: only for accounts nothing refers to (e.g. added by mistake). */
export async function deleteTeacher(schoolId: string, actorId: string, userId: string, confirmUsername: string) {
  const teacher = await loadTeacher(schoolId, userId);
  if (!(await hasNoHistory(schoolId, teacher.id as string))) {
    throw AppError.conflict('This teacher has classes, tests or marks on record. Deactivate instead.');
  }
  if ((teacher.username ?? '') !== confirmUsername.trim().toLowerCase()) {
    throw AppError.validation('Type the username exactly to confirm.');
  }
  await revokeAllSessions(teacher._id);
  await UserModel.deleteOne({ _id: teacher._id, schoolId });
  await recordAudit({
    schoolId,
    actorId,
    action: 'teacher.deleted',
    targetType: 'user',
    targetId: teacher._id,
    summary: `Deleted teacher ${teacher.username ?? teacher.name}`,
  });
}
