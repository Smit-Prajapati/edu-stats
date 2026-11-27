import type { HydratedDocument, Types } from 'mongoose';
import { Role } from '../../common/constants/roles';
import { AppError } from '../../common/errors/AppError';
import type { AuthContext } from '../../common/types/express';
import { parseObjectId } from '../../common/utils/mongo';
import { skipFor, toMongoSort, type PageMeta } from '../../common/utils/pagination';
import { resolveYear } from '../academic-years';
import { recordAudit } from '../audit';
import { ClassModel, ClassSubjectModel } from '../classes/internal';
import { EnrollmentModel } from '../enrollments';
import { SubjectModel } from '../subjects';
import { UserModel } from '../users';
import { getPointSettings, syncTestPoints } from '../points';
import { computeResults, type EntryStatus, type ScoreInput } from './results.calc';
import { ResultModel, TestModel, type TestDoc } from './test.model';
import { marksPendingFilter, withStatusFilter } from './test.pending';
import type { CreateTestInput, SaveMarksInput, TestListQuery, UpdateTestInput } from './test.validator';

type TestRecord = HydratedDocument<TestDoc>;

const schoolOf = (auth: AuthContext) => {
  if (!auth.schoolId) throw AppError.forbidden('This action requires a school account.');
  return auth.schoolId;
};

/** Teachers only see their own tests and tests of classes they are class teacher of; principals see all. */
async function visibleFilter(auth: AuthContext) {
  const schoolId = schoolOf(auth);
  if (auth.role !== Role.Teacher) return { schoolId };
  const led = await ClassModel.find({ schoolId, classTeacherId: auth.userId }).select('_id');
  return { schoolId, $or: [{ teacherId: auth.userId }, { classId: { $in: led.map((c) => c._id) } }] };
}

/** Only the assigned teacher (or a principal) may enter or change marks and publish. */
const canManage = (auth: AuthContext, test: TestRecord) =>
  auth.role !== Role.Teacher || String(test.teacherId) === auth.userId;

async function loadVisible(auth: AuthContext, id: string): Promise<TestRecord> {
  const test = await TestModel.findOne({ _id: parseObjectId(id, 'Test'), ...(await visibleFilter(auth)) });
  if (!test) throw AppError.notFound('Test not found.');
  return test;
}

async function loadManageable(auth: AuthContext, id: string): Promise<TestRecord> {
  const test = await loadVisible(auth, id);
  if (!canManage(auth, test)) throw AppError.forbidden('You can only manage tests for subjects you teach.');
  return test;
}

// ── Lists & options ─────────────────────────────────────────────────────────

/** Class + subject pairs the caller may create tests for (teachers: only their own assignments). */
export async function testOptions(auth: AuthContext) {
  const schoolId = schoolOf(auth);
  const year = await resolveYear(schoolId);
  const rows = await ClassSubjectModel.find({
    schoolId,
    academicYearId: year._id,
    ...(auth.role === Role.Teacher ? { teacherId: auth.userId } : {}),
  });
  const [classes, subjects, teachers] = await Promise.all([
    ClassModel.find({ schoolId, _id: { $in: rows.map((r) => r.classId) } }).select('name'),
    SubjectModel.find({ schoolId, _id: { $in: rows.map((r) => r.subjectId) } }).select('name'),
    UserModel.find({ schoolId, _id: { $in: rows.map((r) => r.teacherId) } }).select('name'),
  ]);
  const className = new Map(classes.map((c) => [c.id as string, c.name]));
  const subjectName = new Map(subjects.map((s) => [s.id as string, s.name]));
  const teacherName = new Map(teachers.map((t) => [t.id as string, t.name]));
  return rows
    .map((r) => ({
      classId: String(r.classId),
      className: className.get(String(r.classId)) ?? '',
      subjectId: String(r.subjectId),
      subjectName: subjectName.get(String(r.subjectId)) ?? '',
      teacherName: teacherName.get(String(r.teacherId)) ?? '',
    }))
    .sort((a, b) => a.className.localeCompare(b.className, undefined, { numeric: true }) || a.subjectName.localeCompare(b.subjectName));
}

/** List rows for the caller. `canManage` says whether they may edit this test, enter its marks and publish it. */
async function toListItems(auth: AuthContext, tests: TestRecord[]) {
  const schoolId = schoolOf(auth);
  const [classes, subjects, teachers] = await Promise.all([
    ClassModel.find({ schoolId, _id: { $in: tests.map((t) => t.classId) } }).select('name'),
    SubjectModel.find({ schoolId, _id: { $in: tests.map((t) => t.subjectId) } }).select('name'),
    UserModel.find({ schoolId, _id: { $in: tests.map((t) => t.teacherId) } }).select('name'),
  ]);
  const className = new Map(classes.map((c) => [c.id as string, c.name]));
  const subjectName = new Map(subjects.map((s) => [s.id as string, s.name]));
  const teacherName = new Map(teachers.map((t) => [t.id as string, t.name]));
  return tests.map((t) => ({
    id: t.id as string,
    name: t.name,
    type: t.type,
    typeLabel: t.typeLabel,
    date: t.date,
    maxMarks: t.maxMarks,
    status: t.status,
    classId: String(t.classId),
    className: className.get(String(t.classId)) ?? '',
    subjectName: subjectName.get(String(t.subjectId)) ?? '',
    teacherName: teacherName.get(String(t.teacherId)) ?? '',
    canManage: canManage(auth, t),
  }));
}

export async function listTests(auth: AuthContext, { page, pageSize, classIds, subjectIds, status, owner, sort, order }: TestListQuery) {
  const schoolId = schoolOf(auth);
  const filter = withStatusFilter(
    {
      ...(await visibleFilter(auth)),
      ...(classIds?.length ? { classId: { $in: classIds } } : {}),
      ...(subjectIds?.length ? { subjectId: { $in: subjectIds } } : {}),
      ...(owner && auth.role === Role.Teacher ? { teacherId: owner === 'mine' ? auth.userId : { $ne: auth.userId } } : {}),
    },
    status,
    new Date(),
  );
  const orderBy = sort ? toMongoSort(sort, order, 'date') : { date: -1 as const, createdAt: -1 as const };
  const [tests, total] = await Promise.all([
    TestModel.find(filter).sort(orderBy).collation({ locale: 'en' }).skip(skipFor(page, pageSize)).limit(pageSize),
    TestModel.countDocuments(filter),
  ]);
  const meta: PageMeta = { page, pageSize, total };
  return { data: await toListItems(auth, tests), meta };
}

/**
 * "Tests waiting for marks": drafts whose date has passed. A teacher sees only the tests they own; a principal sees the
 * whole school, with a small per-teacher breakdown. Counts only, no marks or student data.
 */
export async function marksPendingSummary(auth: AuthContext, now: Date = new Date()) {
  const schoolId = schoolOf(auth);
  const isTeacher = auth.role === Role.Teacher;
  const filter = { schoolId, ...marksPendingFilter(now), ...(isTeacher ? { teacherId: auth.userId } : {}) };

  if (isTeacher) return { total: await TestModel.countDocuments(filter), teachers: [] as { teacherId: string; name: string; count: number }[] };

  const grouped = await TestModel.aggregate<{ _id: Types.ObjectId; count: number }>([
    { $match: { ...filter, schoolId: parseObjectId(schoolId, 'School') } },
    { $group: { _id: '$teacherId', count: { $sum: 1 } } },
    { $sort: { count: -1, _id: 1 } },
    { $limit: 10 },
  ]);
  const [total, people] = await Promise.all([
    TestModel.countDocuments(filter),
    UserModel.find({ schoolId, _id: { $in: grouped.map((g) => g._id) } }).select('name'),
  ]);
  const nameOf = new Map(people.map((p) => [p.id as string, p.name]));
  return {
    total,
    teachers: grouped.map((g) => ({ teacherId: String(g._id), name: nameOf.get(String(g._id)) ?? '', count: g.count })),
  };
}

// ── Create / edit ───────────────────────────────────────────────────────────

export async function createTest(auth: AuthContext, input: CreateTestInput) {
  const schoolId = schoolOf(auth);
  const year = await resolveYear(schoolId);
  const assignment = await ClassSubjectModel.findOne({
    schoolId,
    academicYearId: year._id,
    classId: parseObjectId(input.classId, 'Class'),
    subjectId: parseObjectId(input.subjectId, 'Subject'),
  });
  if (!assignment) throw AppError.notFound('This subject is not assigned to that class.');
  if (auth.role === Role.Teacher && String(assignment.teacherId) !== auth.userId) {
    throw AppError.forbidden('You can only create tests for subjects you teach.');
  }

  const test = await TestModel.create({
    schoolId,
    academicYearId: year._id,
    classId: assignment.classId,
    subjectId: assignment.subjectId,
    teacherId: assignment.teacherId,
    name: input.name,
    type: input.type,
    typeLabel: input.type === 'custom' ? (input.typeLabel ?? '') : '',
    date: input.date,
    maxMarks: input.maxMarks,
    description: input.description ?? '',
    instructions: input.instructions ?? '',
  });
  return (await toListItems(auth, [test]))[0]!;
}

/** Details can be edited while the test is a draft. Published tests are corrected through marks, with an audit trail. */
export async function updateTest(auth: AuthContext, id: string, input: UpdateTestInput) {
  const test = await loadManageable(auth, id);
  if (test.status === 'published') throw AppError.conflict('A published test can no longer be edited.');

  if (input.maxMarks !== undefined) {
    const over = await ResultModel.exists({ testId: test._id, marks: { $gt: input.maxMarks } });
    if (over) throw AppError.validation('Some entered marks are higher than that maximum.');
  }
  if (input.name !== undefined) test.name = input.name;
  if (input.type !== undefined) {
    test.type = input.type;
    test.typeLabel = input.type === 'custom' ? (input.typeLabel ?? test.typeLabel) : '';
  }
  if (input.date !== undefined) test.date = input.date;
  if (input.maxMarks !== undefined) test.maxMarks = input.maxMarks;
  if (input.description !== undefined) test.description = input.description;
  if (input.instructions !== undefined) test.instructions = input.instructions;
  await test.save();
  return getTest(auth, id);
}

// ── Detail (marks grid + preview of ranks and statistics) ───────────────────

export async function getTest(auth: AuthContext, id: string) {
  const schoolId = schoolOf(auth);
  const test = await loadVisible(auth, id);

  const allEnrollments = await EnrollmentModel.find({ schoolId, classId: test.classId, academicYearId: test.academicYearId });
  const results = await ResultModel.find({ testId: test._id });
  // Students who left stay in a test only if they already have a result (history); they never appear in new grids.
  const hasResult = new Set(results.map((r) => String(r.studentUserId)));
  const enrollments = allEnrollments.filter((e) => !e.endedAt || hasResult.has(String(e.studentUserId)));
  const students = await UserModel.find({ schoolId, _id: { $in: enrollments.map((e) => e.studentUserId) } }).select('name username');
  const studentById = new Map(students.map((s) => [s.id as string, s]));
  const resultByStudent = new Map(results.map((r) => [String(r.studentUserId), r]));

  const inputs: ScoreInput[] = enrollments.map((e) => {
    const r = resultByStudent.get(String(e.studentUserId));
    return { id: String(e.studentUserId), status: (r?.status as EntryStatus | undefined) ?? null, marks: r?.marks ?? null };
  });
  const { rows, stats } = computeResults(inputs, test.maxMarks);

  const students_ = enrollments
    .map((e) => {
      const sid = String(e.studentUserId);
      const input = inputs.find((i) => i.id === sid)!;
      return {
        studentUserId: sid,
        name: studentById.get(sid)?.name ?? '',
        rollNumber: e.rollNumber,
        status: input.status,
        marks: input.marks,
        percentage: rows.get(sid)!.percentage,
        rank: rows.get(sid)!.rank,
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));

  return {
    test: { ...(await toListItems(auth, [test]))[0]!, description: test.description, instructions: test.instructions, publishedAt: test.publishedAt },
    canManage: canManage(auth, test),
    students: students_,
    stats,
  };
}

// ── Marks ───────────────────────────────────────────────────────────────────

/**
 * Saves a batch of entries (used by autosave, paste and CSV import). While the test is a draft this is
 * silent; once published every change needs a reason and is written to the audit log.
 */
export async function saveMarks(auth: AuthContext, id: string, input: SaveMarksInput) {
  const schoolId = schoolOf(auth);
  const test = await loadManageable(auth, id);
  const published = test.status === 'published';
  if (published && (input.reason ?? '').length < 3) {
    throw AppError.validation('Please give a reason for correcting published marks.', [
      { path: 'reason', message: 'A reason is required.' },
    ]);
  }

  const enrolled = await EnrollmentModel.find({
    schoolId,
    classId: test.classId,
    academicYearId: test.academicYearId,
    endedAt: null,
  }).select('studentUserId');
  const enrolledIds = new Set(enrolled.map((e) => String(e.studentUserId)));
  const existing = await ResultModel.find({
    testId: test._id,
    studentUserId: { $in: input.entries.map((e) => parseObjectId(e.studentUserId, 'Student')) },
  });
  const existingByStudent = new Map(existing.map((r) => [String(r.studentUserId), r]));

  const ops: Parameters<typeof ResultModel.bulkWrite>[0] = [];
  const changes: { studentUserId: string; from: unknown; to: unknown }[] = [];

  for (const e of input.entries) {
    if (!enrolledIds.has(e.studentUserId)) throw AppError.validation('One of the students is not in this class.');
    if (e.status === 'present' && (e.marks === null || e.marks === undefined)) {
      throw AppError.validation('Enter marks for students marked present.');
    }
    if (e.status === 'present' && e.marks! > test.maxMarks) {
      throw AppError.validation(`Marks cannot be more than ${test.maxMarks}.`);
    }
    const marks = e.status === 'present' ? e.marks! : null;
    const before = existingByStudent.get(e.studentUserId);
    const same = before ? before.status === e.status && (before.marks ?? null) === marks : e.status === null;
    if (same) continue;

    changes.push({
      studentUserId: e.studentUserId,
      from: before ? { status: before.status, marks: before.marks ?? null } : null,
      to: e.status === null ? null : { status: e.status, marks },
    });
    const studentUserId = parseObjectId(e.studentUserId, 'Student');
    ops.push(
      e.status === null
        ? { deleteOne: { filter: { testId: test._id, studentUserId } } }
        : {
            updateOne: {
              filter: { testId: test._id, studentUserId },
              update: { $set: { schoolId, status: e.status, marks, enteredBy: auth.userId } },
              upsert: true,
            },
          },
    );
  }

  if (ops.length > 0) {
    await ResultModel.bulkWrite(ops);
    if (published) {
      await recordAudit({
        schoolId,
        actorId: auth.userId,
        action: 'results.corrected',
        targetType: 'test',
        targetId: test._id,
        summary: `Corrected marks of ${changes.length} student${changes.length === 1 ? '' : 's'} in "${test.name}"`,
        reason: input.reason,
        details: changes,
      });
      await awardPoints(test); // a corrected mark can change the points: write the difference
    }
  }
  return getTest(auth, id);
}

/** Publishes the results. Every enrolled student needs marks, "absent" or "not evaluated" first. */
export async function publishTest(auth: AuthContext, id: string) {
  const schoolId = schoolOf(auth);
  const test = await loadManageable(auth, id);
  if (test.status === 'published') throw AppError.conflict('These results are already published.');

  const detail = await getTest(auth, id);
  if (detail.students.length === 0) throw AppError.validation('This class has no students to publish results for.');
  if (detail.stats.pending > 0) {
    throw AppError.validation(
      `${detail.stats.pending} student${detail.stats.pending === 1 ? ' has' : 's have'} no marks yet. Enter marks, or mark them absent or not evaluated.`,
    );
  }

  test.status = 'published';
  test.publishedAt = new Date();
  // Freeze the point rules now: changing them later must not alter this test's points.
  test.pointsSnapshot = await getPointSettings(schoolId);
  await test.save();
  await recordAudit({
    schoolId,
    actorId: auth.userId,
    action: 'results.published',
    targetType: 'test',
    targetId: test._id,
    summary: `Published results of "${test.name}"`,
  });
  await awardPoints(test);
  return getTest(auth, id);
}

/**
 * Points follow the results. A failure here must not undo a publication or a saved correction: the ledger
 * is brought up to date by the next sync (it only ever writes the difference).
 */
async function awardPoints(test: TestRecord) {
  try {
    await syncTestPoints(test);
  } catch (err) {
    console.error('Could not update points for test', String(test._id), err);
  }
}

export type { Types };
