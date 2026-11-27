import { Types } from 'mongoose';
import { z } from 'zod';
import { paginationSchema, skipFor, type PageMeta } from '../../common/utils/pagination';
import { EnrollmentModel } from '../enrollments';
import { photoUrl } from '../media';
import { ACHIEVEMENTS, PointTransactionModel, SPENDING_KINDS, StudentAchievementModel, balanceOf, earnedOf, topByPoints } from '../points';
import { RewardModel } from '../rewards/reward.model';
import { SubjectModel } from '../subjects';
import { ResultModel, TestModel } from '../tests';
import { computeResults } from '../tests/results.calc';
import type { StudentContext } from './me.context';
import { UserModel } from '../users';
import { awaitingResultsFilter, rankClass, upcomingTestFilter, visibleRank } from './me.rules';

/**
 * What a student reads about themselves. Every function takes the StudentContext built from the signed-in token:
 * there is no way to ask for another student, and nothing here returns another student's marks, ids or any
 * ranking below the top.
 */

const PAGE_PAGINATION = paginationSchema.pick({ page: true, pageSize: true });
export const pageQuery = PAGE_PAGINATION;
export type PageQuery = z.infer<typeof PAGE_PAGINATION>;

/** Top 10 of the student's own class, names and points only. */
async function classTop(ctx: StudentContext) {
  if (!ctx.yearId || !ctx.classId) return [];
  const classId = String(ctx.classId);
  return topByPoints(ctx.schoolId, ctx.yearId, [classId], new Map([[classId, ctx.className]]), { board: 'overall', period: 'all' });
}

/** The cards at the top of the home page: points to spend, points earned, place in class, achievements. */
export async function summary(ctx: StudentContext) {
  const [balance, earned, achievementsEarned, top, classSize] = await Promise.all([
    ctx.yearId ? balanceOf(ctx.schoolId, ctx.yearId, ctx.userId) : 0,
    ctx.yearId ? earnedOf(ctx.schoolId, ctx.yearId, ctx.userId) : 0,
    StudentAchievementModel.countDocuments({ schoolId: ctx.schoolId, studentUserId: ctx.userId }),
    classTop(ctx),
    ctx.yearId && ctx.classId
      ? EnrollmentModel.countDocuments({ schoolId: ctx.schoolId, academicYearId: ctx.yearId, classId: ctx.classId, endedAt: null })
      : 0,
  ]);
  const mine = top.find((row) => row.studentUserId === ctx.userId);
  return {
    name: ctx.name,
    photoUrl: photoUrl(ctx.photoPublicId, 'avatar'),
    className: ctx.className,
    inClass: ctx.classId !== null,
    balance,
    earned,
    rank: mine ? visibleRank(mine.rank, classSize) : null,
    achievementsEarned,
    achievementsTotal: ACHIEVEMENTS.length,
  };
}

/** Most students of one class shown in the class list (a class is far smaller; this only bounds a mistake). */
const CLASS_LIST_MAX = 200;

/**
 * The student's class list: EVERY student of their own class with their points, most first, `isMe` marking their own
 * row. Names, photos and points only: never marks, never another class. Students with no points are listed too.
 */
export async function leaderboard(ctx: StudentContext) {
  if (!ctx.yearId || !ctx.classId) return [];
  const enrolments = await EnrollmentModel.find({
    schoolId: ctx.schoolId,
    academicYearId: ctx.yearId,
    classId: ctx.classId,
    endedAt: null,
  })
    .select('studentUserId')
    .limit(CLASS_LIST_MAX);
  const ids = enrolments.map((e) => e.studentUserId);

  const [users, totals] = await Promise.all([
    UserModel.find({ _id: { $in: ids }, schoolId: ctx.schoolId, status: 'active' }).select('name photoPublicId'),
    PointTransactionModel.aggregate<{ _id: unknown; points: number }>([
      {
        $match: {
          schoolId: new Types.ObjectId(ctx.schoolId),
          academicYearId: ctx.yearId,
          studentUserId: { $in: ids },
          // Spending points on a reward never lowers a place: the list ranks points earned.
          kind: { $nin: [...SPENDING_KINDS] },
        },
      },
      { $group: { _id: '$studentUserId', points: { $sum: '$points' } } },
    ]),
  ]);
  const pointsOf = new Map(totals.map((t) => [String(t._id), t.points]));

  const ranked = rankClass(users.map((u) => ({ id: u.id as string, name: u.name, photoUrl: photoUrl(u.photoPublicId, 'avatar'), points: pointsOf.get(u.id as string) ?? 0 })));
  return ranked.map((r) => ({ rank: r.rank, name: r.name, photoUrl: r.photoUrl, points: r.points, isMe: r.id === ctx.userId }));
}

/** The whole catalogue, with what this student has earned. */
export async function achievements(ctx: StudentContext) {
  const earned = await StudentAchievementModel.find({ schoolId: ctx.schoolId, studentUserId: ctx.userId });
  const byKey = new Map(earned.map((a) => [a.key, a.awardedAt]));
  return ACHIEVEMENTS.map((a) => ({
    key: a.key,
    title: a.title,
    description: a.description,
    earned: byKey.has(a.key),
    awardedAt: byKey.get(a.key) ?? null,
  }));
}

/** The student's own ledger, newest first. */
export async function pointsHistory(ctx: StudentContext, { page, pageSize }: PageQuery) {
  const meta: PageMeta = { page, pageSize, total: 0 };
  if (!ctx.yearId) return { data: [], meta };
  const filter = { schoolId: ctx.schoolId, academicYearId: ctx.yearId, studentUserId: ctx.userId };
  const [rows, total] = await Promise.all([
    PointTransactionModel.find(filter).sort({ createdAt: -1, _id: -1 }).skip(skipFor(page, pageSize)).limit(pageSize),
    PointTransactionModel.countDocuments(filter),
  ]);
  const tests = await TestModel.find({ _id: { $in: rows.map((r) => r.testId).filter(Boolean) } }).select('name');
  const testName = new Map(tests.map((t) => [String(t._id), t.name]));
  return {
    data: rows.map((r) => ({
      id: r.id as string,
      points: r.points,
      kind: r.kind,
      label: r.label,
      reason: r.reason,
      testName: r.testId ? (testName.get(String(r.testId)) ?? null) : null,
      createdAt: r.createdAt,
    })),
    meta: { ...meta, total },
  };
}

/**
 * The student's own published results, newest first. Only their own marks; the class rank is included only when it
 * is a place worth showing (top 10 and top half), never a low one.
 */
export async function results(ctx: StudentContext, { page, pageSize }: PageQuery) {
  const entries = await ResultModel.find({ schoolId: ctx.schoolId, studentUserId: ctx.userId }).select('testId');
  const filter = { schoolId: ctx.schoolId, status: 'published' as const, _id: { $in: entries.map((e) => e.testId) } };
  const [tests, total] = await Promise.all([
    TestModel.find(filter).sort({ date: -1, _id: -1 }).skip(skipFor(page, pageSize)).limit(pageSize),
    TestModel.countDocuments(filter),
  ]);
  const meta: PageMeta = { page, pageSize, total };
  if (tests.length === 0) return { data: [], meta };

  const [subjects, all] = await Promise.all([
    SubjectModel.find({ schoolId: ctx.schoolId, _id: { $in: tests.map((t) => t.subjectId) } }).select('name'),
    ResultModel.find({ schoolId: ctx.schoolId, testId: { $in: tests.map((t) => t._id) } }),
  ]);
  const subjectName = new Map(subjects.map((s) => [String(s._id), s.name]));
  const byTest = new Map<string, typeof all>();
  for (const r of all) byTest.set(String(r.testId), [...(byTest.get(String(r.testId)) ?? []), r]);

  const data = tests.map((t) => {
    const classResults = byTest.get(String(t._id)) ?? [];
    const { rows, stats } = computeResults(
      classResults.map((r) => ({ id: String(r.studentUserId), status: r.status, marks: r.marks ?? null })),
      t.maxMarks,
    );
    const mine = classResults.find((r) => String(r.studentUserId) === ctx.userId);
    const row = rows.get(ctx.userId);
    return {
      id: t.id as string,
      name: t.name,
      subjectName: subjectName.get(String(t.subjectId)) ?? '',
      date: t.date,
      maxMarks: t.maxMarks,
      status: mine?.status ?? 'not_evaluated',
      marks: mine?.status === 'present' ? (mine.marks ?? null) : null,
      percentage: row?.percentage ?? null,
      rank: visibleRank(row?.rank ?? null, stats.scored),
    };
  });
  return { data, meta };
}

export const upcomingQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
  /** The home card asks for just the next few. */
  limit: z.coerce.number().int().min(1).max(10).optional(),
});
export type UpcomingQuery = z.infer<typeof upcomingQuery>;

/**
 * Tests coming up for the student's own class: switched on by the teacher, not published yet, dated today or later,
 * soonest first. Only what is needed to prepare (subject, name, date, type, max marks, notes): never marks.
 */
export async function upcomingTests(ctx: StudentContext, { page, pageSize, limit }: UpcomingQuery, now = new Date()) {
  const size = limit ?? pageSize;
  const meta: PageMeta = { page: limit ? 1 : page, pageSize: size, total: 0 };
  if (!ctx.yearId || !ctx.classId) return { data: [], meta };

  const filter = upcomingTestFilter({ schoolId: ctx.schoolId, yearId: ctx.yearId, classId: ctx.classId }, now);
  const [tests, total] = await Promise.all([
    TestModel.find(filter)
      .sort({ date: 1, _id: 1 })
      .skip(limit ? 0 : skipFor(page, pageSize))
      .limit(size),
    TestModel.countDocuments(filter),
  ]);
  const subjects = await SubjectModel.find({ schoolId: ctx.schoolId, _id: { $in: tests.map((t) => t.subjectId) } }).select('name');
  const subjectName = new Map(subjects.map((s) => [String(s._id), s.name]));
  return {
    data: tests.map((t) => ({
      id: t.id as string,
      name: t.name,
      subjectName: subjectName.get(String(t.subjectId)) ?? '',
      type: t.type,
      typeLabel: t.typeLabel,
      date: t.date,
      maxMarks: t.maxMarks,
      description: t.description,
      instructions: t.instructions,
    })),
    meta: { ...meta, total },
  };
}

/** The most "awaiting results" rows shown at once; the 30-day window keeps it short anyway. */
const AWAITING_LIMIT = 20;

/**
 * Tests the student's class has already held (dated before today, within 30 days) whose results are not published
 * yet, newest first. Only what identifies the test: never marks, the teacher, or how overdue it is.
 */
export async function awaitingResults(ctx: StudentContext, now = new Date()) {
  if (!ctx.yearId || !ctx.classId) return [];
  const filter = awaitingResultsFilter({ schoolId: ctx.schoolId, yearId: ctx.yearId, classId: ctx.classId }, now);
  const tests = await TestModel.find(filter).sort({ date: -1, _id: -1 }).limit(AWAITING_LIMIT);
  if (tests.length === 0) return [];
  const subjects = await SubjectModel.find({ schoolId: ctx.schoolId, _id: { $in: tests.map((t) => t.subjectId) } }).select('name');
  const subjectName = new Map(subjects.map((s) => [String(s._id), s.name]));
  return tests.map((t) => ({
    id: t.id as string,
    name: t.name,
    subjectName: subjectName.get(String(t.subjectId)) ?? '',
    type: t.type,
    typeLabel: t.typeLabel,
    date: t.date,
  }));
}

/** The rewards a student can see: switched-on ones only, with what they need to decide (never other students). */
export async function rewards(ctx: StudentContext) {
  const rows = await RewardModel.find({ schoolId: ctx.schoolId, active: true }).sort({ cost: 1, name: 1 }).limit(100);
  return rows.map((r) => ({
    id: r.id as string,
    name: r.name,
    description: r.description,
    cost: r.cost,
    stock: r.stock ?? null,
    soldOut: r.stock != null && r.stock <= 0,
    requiresApproval: r.requiresApproval,
  }));
}

