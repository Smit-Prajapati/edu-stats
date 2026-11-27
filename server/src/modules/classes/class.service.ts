import type { HydratedDocument, Types } from 'mongoose';
import { Role } from '../../common/constants/roles';
import { AppError } from '../../common/errors/AppError';
import { isDuplicateKeyError, parseObjectId } from '../../common/utils/mongo';
import { resolveYear } from '../academic-years';
import { EnrollmentModel, countStudentsByClass } from '../enrollments';
import { photoUrl } from '../media';
import { SubjectModel } from '../subjects';
import { UserModel } from '../users';
import { ClassModel, ClassSubjectModel, type ClassDoc } from './class.model';
import type { ClassInput, ClassSubjectInput, ClassUpdateInput } from './class.validator';

const NAME_TAKEN = 'A class with this name already exists in that academic year.';

const toDto = (c: HydratedDocument<ClassDoc>, teacherName: string, studentCount = 0) => ({
  id: c.id as string,
  name: c.name,
  academicYearId: String(c.academicYearId),
  classTeacher: { id: String(c.classTeacherId), name: teacherName },
  studentCount,
});

/** The teacher must exist, be active and belong to this school. */
async function requireTeacher(schoolId: string, id: string) {
  const teacher = await UserModel.findOne({
    _id: parseObjectId(id, 'Teacher'),
    schoolId,
    role: Role.Teacher,
    status: 'active',
  });
  if (!teacher) throw AppError.notFound('Teacher not found.');
  return teacher;
}

export async function listClasses(schoolId: string, academicYearId?: string) {
  const year = await resolveYear(schoolId, academicYearId);
  const [classes, counts] = await Promise.all([
    ClassModel.find({ schoolId, academicYearId: year._id }).sort({ name: 1 }).collation({ locale: 'en', numericOrdering: true }),
    countStudentsByClass(schoolId, year._id),
  ]);
  const teachers = await UserModel.find({ _id: { $in: classes.map((c) => c.classTeacherId) } }).select('name');
  const teacherName = new Map(teachers.map((t) => [t.id as string, t.name]));
  return classes.map((c) => toDto(c, teacherName.get(String(c.classTeacherId)) ?? '', counts.get(c.id) ?? 0));
}

export async function createClass(schoolId: string, input: ClassInput) {
  const [year, teacher] = await Promise.all([
    resolveYear(schoolId, input.academicYearId),
    requireTeacher(schoolId, input.classTeacherId),
  ]);
  try {
    const cls = await ClassModel.create({ schoolId, academicYearId: year._id, name: input.name, classTeacherId: teacher._id });
    return toDto(cls, teacher.name);
  } catch (err) {
    if (isDuplicateKeyError(err)) throw AppError.conflict(NAME_TAKEN);
    throw err;
  }
}

/** Rename a class and/or change its class teacher. */
export async function updateClass(schoolId: string, id: string, input: ClassUpdateInput) {
  const cls = await ClassModel.findOne({ _id: parseObjectId(id, 'Class'), schoolId });
  if (!cls) throw AppError.notFound('Class not found.');
  if (input.name !== undefined) cls.name = input.name;
  if (input.classTeacherId !== undefined) cls.classTeacherId = (await requireTeacher(schoolId, input.classTeacherId))._id;
  try {
    await cls.save();
  } catch (err) {
    if (isDuplicateKeyError(err)) throw AppError.conflict(NAME_TAKEN);
    throw err;
  }
  const teacher = await UserModel.findById(cls.classTeacherId).select('name');
  return toDto(cls, teacher?.name ?? '');
}

// ── Subjects taught in a class ──────────────────────────────────────────────

async function requireClass(schoolId: string, id: string) {
  const cls = await ClassModel.findOne({ _id: parseObjectId(id, 'Class'), schoolId });
  if (!cls) throw AppError.notFound('Class not found.');
  return cls;
}

export async function listClassSubjects(schoolId: string, classId: string) {
  const cls = await requireClass(schoolId, classId);
  const rows = await ClassSubjectModel.find({ schoolId, classId: cls._id });
  const [subjects, teachers] = await Promise.all([
    SubjectModel.find({ schoolId, _id: { $in: rows.map((r) => r.subjectId) } }),
    UserModel.find({ schoolId, _id: { $in: rows.map((r) => r.teacherId) } }).select('name'),
  ]);
  const subjectName = new Map(subjects.map((s) => [s.id as string, s.name]));
  const teacherName = new Map(teachers.map((t) => [t.id as string, t.name]));
  return rows
    .map((r) => ({
      id: r.id as string,
      subjectId: String(r.subjectId),
      subjectName: subjectName.get(String(r.subjectId)) ?? '',
      teacherId: String(r.teacherId),
      teacherName: teacherName.get(String(r.teacherId)) ?? '',
    }))
    .sort((a, b) => a.subjectName.localeCompare(b.subjectName));
}

export async function assignSubject(schoolId: string, classId: string, input: ClassSubjectInput) {
  const cls = await requireClass(schoolId, classId);
  const [subject, teacher] = await Promise.all([
    SubjectModel.findOne({ _id: parseObjectId(input.subjectId, 'Subject'), schoolId }),
    requireTeacher(schoolId, input.teacherId),
  ]);
  if (!subject) throw AppError.notFound('Subject not found.');
  try {
    const row = await ClassSubjectModel.create({
      schoolId,
      academicYearId: cls.academicYearId,
      classId: cls._id,
      subjectId: subject._id,
      teacherId: teacher._id,
    });
    return { id: row.id as string, subjectId: subject.id as string, subjectName: subject.name, teacherId: teacher.id as string, teacherName: teacher.name };
  } catch (err) {
    if (isDuplicateKeyError(err)) throw AppError.conflict('This subject is already assigned to the class.');
    throw err;
  }
}

export async function removeSubject(schoolId: string, classId: string, assignmentId: string) {
  const cls = await requireClass(schoolId, classId);
  const result = await ClassSubjectModel.deleteOne({ _id: parseObjectId(assignmentId, 'Assignment'), schoolId, classId: cls._id });
  if (result.deletedCount === 0) throw AppError.notFound('Assignment not found.');
}

/**
 * A teacher's own classes this year: classes they lead and/or teach a subject in,
 * with only the subjects THEY teach. Nothing else about other classes is exposed.
 */
export async function listTeachingClasses(schoolId: string, teacherId: string) {
  const year = await resolveYear(schoolId);
  const [led, taught] = await Promise.all([
    ClassModel.find({ schoolId, academicYearId: year._id, classTeacherId: teacherId }),
    ClassSubjectModel.find({ schoolId, academicYearId: year._id, teacherId }),
  ]);
  const classIds = new Set([...led.map((c) => c.id as string), ...taught.map((t) => String(t.classId))]);
  const [classes, subjects, counts] = await Promise.all([
    ClassModel.find({ schoolId, _id: { $in: [...classIds] } }).sort({ name: 1 }).collation({ locale: 'en', numericOrdering: true }),
    SubjectModel.find({ schoolId, _id: { $in: taught.map((t) => t.subjectId) } }).select('name'),
    countStudentsByClass(schoolId, year._id),
  ]);
  const subjectName = new Map(subjects.map((s) => [s.id as string, s.name]));
  const ledIds = new Set(led.map((c) => c.id as string));
  return classes.map((c) => ({
    id: c.id as string,
    name: c.name,
    isClassTeacher: ledIds.has(c.id as string),
    studentCount: counts.get(c.id as string) ?? 0,
    subjects: taught
      .filter((t) => String(t.classId) === c.id)
      .map((t) => ({ id: String(t.subjectId), name: subjectName.get(String(t.subjectId)) ?? '' })),
  }));
}

/**
 * The students of one of the teacher's own classes (a class they lead or teach a subject in): name, roll number and
 * photo only. No username, password, gender or points, and a class that is not theirs is simply "not found".
 */
export async function listTeachingClassStudents(schoolId: string, teacherId: string, classId: string) {
  const year = await resolveYear(schoolId);
  const id = parseObjectId(classId, 'Class');
  const [led, taught] = await Promise.all([
    ClassModel.exists({ _id: id, schoolId, academicYearId: year._id, classTeacherId: teacherId }),
    ClassSubjectModel.exists({ schoolId, academicYearId: year._id, classId: id, teacherId }),
  ]);
  if (!led && !taught) throw AppError.notFound('Class not found.');

  const enrolments = await EnrollmentModel.find({ schoolId, academicYearId: year._id, classId: id, endedAt: null }).select('studentUserId rollNumber');
  const users = await UserModel.find({ _id: { $in: enrolments.map((e) => e.studentUserId) }, schoolId, role: Role.Student, status: 'active' }).select('name photoPublicId');
  const rollOf = new Map(enrolments.map((e) => [String(e.studentUserId), e.rollNumber ?? '']));
  const collator = new Intl.Collator('en', { sensitivity: 'base', numeric: true });
  return users
    .map((u) => ({ id: u.id as string, name: u.name, rollNumber: rollOf.get(u.id as string) ?? '', photoUrl: photoUrl(u.photoPublicId, 'thumb') }))
    .sort((a, b) => collator.compare(a.name, b.name));
}

/** Tenant-checked lookup used by other modules (e.g. student enrollment). */
export function findClassForSchool(schoolId: string, id: string) {
  return ClassModel.findOne({ _id: parseObjectId(id, 'Class'), schoolId });
}

export function countClassesInYear(schoolId: string, academicYearId: Types.ObjectId) {
  return ClassModel.countDocuments({ schoolId, academicYearId });
}
