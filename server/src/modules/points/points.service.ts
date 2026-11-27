import { Types } from 'mongoose';
import { z } from 'zod';
import { Role } from '../../common/constants/roles';
import { AppError } from '../../common/errors/AppError';
import type { PhotoPreset } from '../../config/mediaConfig';
import { csvQuery } from '../../common/utils/listFilters';
import { objectIdString, parseObjectId } from '../../common/utils/mongo';
import { resolveYear } from '../academic-years';
import { recordAudit } from '../audit';
import { ClassModel, ClassSubjectModel } from '../classes/internal';
import { EnrollmentModel } from '../enrollments';
import { photoUrl } from '../media';
import { TestModel } from '../tests/test.model';
import { UserModel } from '../users';
import { getPointSettings } from './points.award';
import { PointSettingsModel, PointTransactionModel, SPENDING_KINDS, StudentAchievementModel } from './points.model';
import { ACHIEVEMENTS, pointSettingsSchema, type PointSettings } from './points.rules';

interface Caller {
  userId: string;
  role: string;
}

const LEADERBOARD_SIZE = 10;
/** How many rows are read before the ranks are cut at `LEADERBOARD_SIZE`: room for ties, so nobody tied is left off. */
const LEADERBOARD_FETCH_MAX = 200;
const HISTORY_SIZE = 50;

// ── Who may see which classes ───────────────────────────────────────────────

/** Class ids the caller may look at: every class for principals/admins, own classes (led or taught) for teachers. */
export async function visibleClasses(schoolId: string, caller: Caller, yearId: Types.ObjectId) {
  if (caller.role === Role.Teacher) {
    const [led, taught] = await Promise.all([
      ClassModel.find({ schoolId, academicYearId: yearId, classTeacherId: caller.userId }).select('_id'),
      ClassSubjectModel.find({ schoolId, academicYearId: yearId, teacherId: caller.userId }).select('classId'),
    ]);
    const ids = new Set([...led.map((c) => String(c._id)), ...taught.map((t) => String(t.classId))]);
    return ClassModel.find({ schoolId, _id: { $in: [...ids] } }).sort({ name: 1 }).collation({ locale: 'en', numericOrdering: true });
  }
  return ClassModel.find({ schoolId, academicYearId: yearId }).sort({ name: 1 }).collation({ locale: 'en', numericOrdering: true });
}

/** Current enrolments in the given classes (students who left are not on any board). */
const enrolmentsIn = (schoolId: string, yearId: Types.ObjectId, classIds: Types.ObjectId[]) =>
  EnrollmentModel.find({ schoolId, academicYearId: yearId, classId: { $in: classIds }, endedAt: null });

// ── Settings ────────────────────────────────────────────────────────────────

export const getSettings = (schoolId: string) => getPointSettings(schoolId);

export async function saveSettings(schoolId: string, actorId: string, input: PointSettings) {
  await PointSettingsModel.findOneAndUpdate({ schoolId }, { ...input, updatedBy: actorId }, { upsert: true, returnDocument: 'after' });
  await recordAudit({
    schoolId,
    actorId,
    action: 'points.rules_changed',
    targetType: 'school',
    targetId: parseObjectId(schoolId),
    summary: 'Changed the point rules (applies to results published from now on)',
    details: input,
  });
  return getPointSettings(schoolId);
}

// ── Leaderboard ─────────────────────────────────────────────────────────────

export const leaderboardQuery = z.object({
  board: z.enum(['overall', 'improvement']).default('overall'),
  period: z.enum(['all', 'month', 'week']).default('all'),
  classIds: csvQuery(z.string().regex(objectIdString)),
});

const DAY = 24 * 60 * 60 * 1000;
const PERIOD_DAYS = { month: 30, week: 7 } as const;

interface TopOptions {
  board: 'overall' | 'improvement';
  period: 'all' | 'month' | 'week';
  /** Which size of photo to return with each row (the board shows them much larger than a list does). */
  photoPreset?: PhotoPreset;
  /** Count only points earned on these tests (a subject's tests). Manual awards have no test, so they are left out. */
  testIds?: Types.ObjectId[];
  /**
   * competition (default): ties share a rank and the next rank skips (1, 1, 3). dense: places follow the distinct
   * scores (1, 1, 2, 3), so a group that ties for second place is shown as second however many tied for first. Smartboards
   * use dense so every group of equal scores gets its own podium place.
   */
  ranking?: 'competition' | 'dense';
}

/**
 * The shared ranking: the top few students of the given classes by points, positive points only, ties sharing a
 * rank. Used by the staff leaderboard and by smartboards, so both always agree. Callers decide WHICH classes are
 * allowed; this only ranks. Only names, class and points leave it: never marks, never a bottom ranking.
 */
export async function topByPoints(
  schoolId: string,
  yearId: Types.ObjectId,
  classIds: string[],
  classNames: ReadonlyMap<string, string>,
  { board, period, photoPreset = 'avatar', testIds, ranking = 'competition' }: TopOptions,
) {
  if (classIds.length === 0) return [];
  const enrolments = await enrolmentsIn(schoolId, yearId, classIds.map((id) => new Types.ObjectId(id)));
  const classByStudent = new Map(enrolments.map((e) => [String(e.studentUserId), String(e.classId)]));

  const match: Record<string, unknown> = {
    schoolId: new Types.ObjectId(schoolId),
    academicYearId: yearId,
    studentUserId: { $in: enrolments.map((e) => e.studentUserId) },
    // Spending points on a reward never lowers a student's place on a leaderboard.
    kind: { $nin: [...SPENDING_KINDS] },
  };
  if (board === 'improvement') match.ruleKey = 'improvement';
  if (testIds) match.testId = { $in: testIds };
  if (period !== 'all') match.createdAt = { $gte: new Date(Date.now() - PERIOD_DAYS[period] * DAY) };

  const totals = await PointTransactionModel.aggregate<{ _id: Types.ObjectId; points: number }>([
    { $match: match },
    { $group: { _id: '$studentUserId', points: { $sum: '$points' } } },
    { $match: { points: { $gt: 0 } } },
    { $sort: { points: -1, _id: 1 } },
    { $limit: LEADERBOARD_FETCH_MAX },
  ]);

  const users = await UserModel.find({ _id: { $in: totals.map((t) => t._id) } }).select('name photoPublicId');
  const nameById = new Map(users.map((u) => [u.id as string, u.name]));
  const photoById = new Map(users.map((u) => [u.id as string, photoUrl(u.photoPublicId, photoPreset)]));

  let lastPoints: number | null = null;
  let lastRank = 0;
  const ranked = totals.map((t, index) => {
    // Ties share a rank. Competition ranking then skips (1, 1, 3); dense ranking does not (1, 1, 2).
    const rank = t.points === lastPoints ? lastRank : ranking === 'dense' ? lastRank + 1 : index + 1;
    lastPoints = t.points;
    lastRank = rank;
    const classId = classByStudent.get(String(t._id)) ?? '';
    return {
      rank,
      studentUserId: String(t._id),
      name: nameById.get(String(t._id)) ?? '',
      photoUrl: photoById.get(String(t._id)) ?? null,
      classId,
      className: classNames.get(classId) ?? '',
      points: t.points,
    };
  });
  // Top ranks, not top rows: everyone who shares a rank inside the top 10 stays on the list (ties are never cut in half).
  return ranked.filter((r) => r.rank <= LEADERBOARD_SIZE);
}

/** The staff leaderboard: top 10 over the classes the caller may see (all for principals, own for teachers). */
export async function leaderboard(schoolId: string, caller: Caller, query: z.infer<typeof leaderboardQuery>) {
  const year = await resolveYear(schoolId);
  const classes = await visibleClasses(schoolId, caller, year._id);
  const allowed = new Set(classes.map((c) => String(c._id)));
  const wanted = query.classIds?.length ? query.classIds.filter((id) => allowed.has(id)) : [...allowed];
  const classMeta = classes.map((c) => ({ id: c.id as string, name: c.name }));
  const data = await topByPoints(schoolId, year._id, wanted, new Map(classMeta.map((c) => [c.id, c.name])), query);
  return { data, classes: classMeta };
}

// ── Students the caller may award, manual awards, history ───────────────────

async function requireStudentInScope(schoolId: string, caller: Caller, studentId: string) {
  const year = await resolveYear(schoolId);
  const student = await UserModel.findOne({ _id: parseObjectId(studentId, 'Student'), schoolId, role: Role.Student, status: 'active' });
  if (!student) throw AppError.notFound('Student not found.');
  const enrolment = await EnrollmentModel.findOne({ schoolId, academicYearId: year._id, studentUserId: student._id, endedAt: null });
  if (!enrolment) throw AppError.notFound('Student is not in a class this year.');
  if (caller.role === Role.Teacher) {
    const classes = await visibleClasses(schoolId, caller, year._id);
    if (!classes.some((c) => String(c._id) === String(enrolment.classId))) {
      throw AppError.forbidden('You can only manage points for students in your own classes.');
    }
  }
  return { student, enrolment, year };
}

export async function awardableStudents(schoolId: string, caller: Caller) {
  const year = await resolveYear(schoolId);
  const classes = await visibleClasses(schoolId, caller, year._id);
  const enrolments = await enrolmentsIn(schoolId, year._id, classes.map((c) => c._id));
  const users = await UserModel.find({ schoolId, role: Role.Student, status: 'active', _id: { $in: enrolments.map((e) => e.studentUserId) } })
    .select('name photoPublicId')
    .sort({ name: 1 })
    .limit(500);
  const classById = new Map(classes.map((c) => [String(c._id), c]));
  const classOf = new Map(enrolments.map((e) => [String(e.studentUserId), String(e.classId)]));
  return users.map((u) => {
    const classId = classOf.get(u.id as string) ?? '';
    return { id: u.id as string, name: u.name, photoUrl: photoUrl(u.photoPublicId, 'thumb'), classId, className: classById.get(classId)?.name ?? '' };
  });
}

export const awardSchema = z.object({
  studentUserId: z.string().regex(objectIdString, 'Choose a student.'),
  points: z
    .number()
    .int('Use whole points.')
    .min(-100)
    .max(100)
    .refine((n) => n !== 0, { message: 'Enter more or fewer than zero points.' }),
  reason: z.string().trim().min(3, 'Give a short reason.').max(200),
});
export type AwardInput = z.infer<typeof awardSchema>;

/** A manual award or deduction: one ledger row plus an audit entry. */
export async function awardManually(schoolId: string, caller: Caller, input: AwardInput) {
  const { student, enrolment, year } = await requireStudentInScope(schoolId, caller, input.studentUserId);
  await PointTransactionModel.create({
    schoolId,
    academicYearId: year._id,
    studentUserId: student._id,
    classId: enrolment.classId,
    ruleKey: 'manual',
    kind: 'manual',
    points: input.points,
    label: input.points > 0 ? 'Awarded by a teacher' : 'Points taken away',
    reason: input.reason,
    awardedBy: caller.userId,
  });
  await recordAudit({
    schoolId,
    actorId: caller.userId,
    action: 'points.awarded',
    targetType: 'user',
    targetId: student._id,
    summary: `${input.points > 0 ? 'Awarded' : 'Took away'} ${Math.abs(input.points)} point${Math.abs(input.points) === 1 ? '' : 's'} ${input.points > 0 ? 'to' : 'from'} ${student.username ?? student.name}`,
    reason: input.reason,
  });
  return { totalPoints: await totalFor(schoolId, year._id, student._id) };
}

async function totalFor(schoolId: string, yearId: Types.ObjectId, studentId: Types.ObjectId) {
  const [row] = await PointTransactionModel.aggregate<{ total: number }>([
    { $match: { schoolId: new Types.ObjectId(schoolId), academicYearId: yearId, studentUserId: studentId } },
    { $group: { _id: null, total: { $sum: '$points' } } },
  ]);
  return row?.total ?? 0;
}

export async function studentHistory(schoolId: string, caller: Caller, studentId: string) {
  const { student, enrolment, year } = await requireStudentInScope(schoolId, caller, studentId);
  const [transactions, achievements, cls, total] = await Promise.all([
    PointTransactionModel.find({ schoolId, academicYearId: year._id, studentUserId: student._id }).sort({ createdAt: -1 }).limit(HISTORY_SIZE),
    StudentAchievementModel.find({ schoolId, studentUserId: student._id }).sort({ awardedAt: -1 }),
    ClassModel.findOne({ _id: enrolment.classId, schoolId }).select('name'),
    totalFor(schoolId, year._id, student._id),
  ]);
  const tests = await TestModel.find({ _id: { $in: transactions.map((t) => t.testId).filter(Boolean) } }).select('name');
  const testName = new Map(tests.map((t) => [String(t._id), t.name]));
  const catalogue = new Map<string, (typeof ACHIEVEMENTS)[number]>(ACHIEVEMENTS.map((a) => [a.key, a]));
  return {
    student: { id: student.id as string, name: student.name, className: cls?.name ?? '' },
    total,
    transactions: transactions.map((t) => ({
      id: t.id as string,
      points: t.points,
      kind: t.kind,
      label: t.label,
      reason: t.reason,
      testName: t.testId ? (testName.get(String(t.testId)) ?? null) : null,
      createdAt: t.createdAt,
    })),
    achievements: achievements.flatMap((a) => {
      const def = catalogue.get(a.key);
      return def ? [{ key: def.key, title: def.title, description: def.description, awardedAt: a.awardedAt }] : [];
    }),
  };
}

export async function achievementCatalogue(schoolId: string) {
  const counts = await StudentAchievementModel.aggregate<{ _id: string; n: number }>([
    { $match: { schoolId: new Types.ObjectId(schoolId) } },
    { $group: { _id: '$key', n: { $sum: 1 } } },
  ]);
  const byKey = new Map(counts.map((c) => [c._id, c.n]));
  return ACHIEVEMENTS.map((a) => ({ key: a.key, title: a.title, description: a.description, awardedCount: byKey.get(a.key) ?? 0 }));
}

export { pointSettingsSchema };
