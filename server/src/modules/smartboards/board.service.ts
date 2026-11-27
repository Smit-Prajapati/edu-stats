import { Types } from 'mongoose';
import { z } from 'zod';
import { Role } from '../../common/constants/roles';
import { BOARD_EVERYONE_MAX } from '../../config/boardConfig';
import { AppError } from '../../common/errors/AppError';
import { objectIdString } from '../../common/utils/mongo';
import { findCurrentYear } from '../academic-years';
import { ClassModel } from '../classes/internal';
import { EnrollmentModel } from '../enrollments';
import { ACHIEVEMENTS, PointTransactionModel, SPENDING_KINDS, StudentAchievementModel, topByPoints } from '../points';
import { SchoolModel } from '../schools';
import { SubjectModel } from '../subjects';
import { TestModel } from '../tests';
import { photoUrl } from '../media';
import { UserModel } from '../users';
import { classesInScope, type ClassRef } from './board.scope';
import { SmartboardModel } from './smartboard.model';

/** What the board screen reads. Everything here is limited to the classes of the signed-in board, server-side. */

const ACHIEVEMENT_COUNT = 8;
const IMPROVED_PERIOD = 'month' as const;

interface BoardContext {
  schoolId: string;
  name: string;
  show: string;
  slideSeconds: number;
  allClasses: boolean;
  classes: ClassRef[];
  yearId: string | null;
}

/**
 * Finds the board behind the token. The account is checked on every call (not only at sign-in), so a deactivated
 * board stops working at once instead of living on until its access token expires.
 */
async function loadContext(schoolId: string, userId: string): Promise<BoardContext> {
  const [user, board] = await Promise.all([
    UserModel.findOne({ _id: userId, schoolId, role: Role.Display, status: 'active' }).select('_id'),
    SmartboardModel.findOne({ schoolId, userId }),
  ]);
  if (!user || !board) throw AppError.sessionExpired();

  const year = await findCurrentYear(schoolId);
  const classes = year
    ? await ClassModel.find({ schoolId, academicYearId: year._id })
        .sort({ name: 1 })
        .collation({ locale: 'en', numericOrdering: true })
        .select('name')
    : [];
  return {
    schoolId,
    name: board.name,
    show: board.show,
    slideSeconds: board.slideSeconds,
    allClasses: board.classIds.length === 0,
    classes: classesInScope(
      board.classIds.map(String),
      classes.map((c) => ({ id: c.id as string, name: c.name })),
    ),
    yearId: year ? (year.id as string) : null,
  };
}

/** The board's own setup: its name, the school, how it rotates, and the classes it may show. */
export async function boardConfig(schoolId: string, userId: string) {
  const ctx = await loadContext(schoolId, userId);
  const school = await SchoolModel.findById(schoolId).select('name').lean();
  return {
    name: ctx.name,
    schoolName: school?.name ?? '',
    show: ctx.show,
    slideSeconds: ctx.slideSeconds,
    allClasses: ctx.allClasses,
    classes: ctx.classes,
  };
}

export const boardLeaderboardQuery = z.object({
  /** One class of this board. Omitted = every class of the board together. */
  classId: z.string().regex(objectIdString).optional(),
  /** Points earned in one subject only. Omitted = all subjects. */
  subjectId: z.string().regex(objectIdString).optional(),
});

const publicRow = (r: { rank: number; name: string; photoUrl: string | null; className: string; points: number }) => ({
  rank: r.rank,
  name: r.name,
  photoUrl: r.photoUrl,
  className: r.className,
  points: r.points,
});

async function top(
  schoolId: string,
  userId: string,
  classId: string | undefined,
  board: 'overall' | 'improvement',
  subjectId?: string,
) {
  const ctx = await loadContext(schoolId, userId);
  if (!ctx.yearId) return [];
  if (classId && !ctx.classes.some((c) => c.id === classId)) throw AppError.notFound('That class is not on this board.');
  const ids = classId ? [classId] : ctx.classes.map((c) => c.id);
  // A subject board counts only the points of that subject's published tests in the board's classes.
  let testIds: Types.ObjectId[] | undefined;
  if (subjectId) {
    const tests = await TestModel.find({ schoolId, academicYearId: ctx.yearId, classId: { $in: ids }, subjectId, status: 'published' }).select('_id');
    if (tests.length === 0) return [];
    testIds = tests.map((t) => t._id as Types.ObjectId);
  }
  const rows = await topByPoints(
    schoolId,
    new Types.ObjectId(ctx.yearId),
    ids,
    new Map(ctx.classes.map((c) => [c.id, c.name])),
    { board, period: board === 'improvement' ? IMPROVED_PERIOD : 'all', photoPreset: 'board', ranking: 'dense', ...(testIds && { testIds }) },
  );
  return rows.map(publicRow);
}

/** Top 10 by points: the board's classes together, or one class. Positive points only, ties share a rank. */
export const boardLeaderboard = (schoolId: string, userId: string, classId?: string, subjectId?: string) =>
  top(schoolId, userId, classId, 'overall', subjectId);

/**
 * The subjects that have a slide on this board: every subject in which at least one student of the board's classes
 * has earned points from a published test. Only ids and names; nothing about who earned what.
 */
export async function boardSubjects(schoolId: string, userId: string) {
  const ctx = await loadContext(schoolId, userId);
  if (!ctx.yearId || ctx.classes.length === 0) return [];
  const classIds = ctx.classes.map((c) => c.id);
  const [tests, enrolments] = await Promise.all([
    TestModel.find({ schoolId, academicYearId: ctx.yearId, classId: { $in: classIds }, status: 'published' }).select('subjectId'),
    EnrollmentModel.find({ schoolId, academicYearId: ctx.yearId, classId: { $in: classIds }, endedAt: null }).select('studentUserId'),
  ]);
  if (tests.length === 0 || enrolments.length === 0) return [];

  // A test counts when some student earned positive points on it (spending rows never count).
  const earned = await PointTransactionModel.aggregate<{ _id: Types.ObjectId }>([
    {
      $match: {
        schoolId: new Types.ObjectId(schoolId),
        studentUserId: { $in: enrolments.map((e) => e.studentUserId) },
        testId: { $in: tests.map((t) => t._id) },
        kind: { $nin: [...SPENDING_KINDS] },
      },
    },
    { $group: { _id: { testId: '$testId', student: '$studentUserId' }, points: { $sum: '$points' } } },
    { $match: { points: { $gt: 0 } } },
    { $group: { _id: '$_id.testId' } },
  ]);
  const testsWithPoints = new Set(earned.map((e) => String(e._id)));
  const subjectIds = [...new Set(tests.filter((t) => testsWithPoints.has(String(t._id))).map((t) => String(t.subjectId)))];
  if (subjectIds.length === 0) return [];

  const subjects = await SubjectModel.find({ _id: { $in: subjectIds }, schoolId }).select('name');
  const collator = new Intl.Collator('en', { sensitivity: 'base', numeric: true });
  return subjects.map((s) => ({ id: s.id as string, name: s.name })).sort((a, b) => collator.compare(a.name, b.name));
}

/** Most improved over the last 30 days, across the board's classes. */
export const boardImproved = (schoolId: string, userId: string) => top(schoolId, userId, undefined, 'improvement');

/**
 * Every student of the board's classes, for the neutral "Everyone" slide: name, class and photo address, nothing else.
 * No ranks, no points, no marks and no ids, so listing a student here says nothing about how they are doing. Ordered by
 * class (in the board's class order) and then by name; current enrolments of active students only.
 */
export async function boardStudents(schoolId: string, userId: string) {
  const ctx = await loadContext(schoolId, userId);
  if (!ctx.yearId || ctx.classes.length === 0) return [];
  const enrolments = await EnrollmentModel.find({
    schoolId,
    academicYearId: ctx.yearId,
    classId: { $in: ctx.classes.map((c) => c.id) },
    endedAt: null,
  }).select('studentUserId classId');

  const users = await UserModel.find({
    _id: { $in: enrolments.map((e) => e.studentUserId) },
    schoolId,
    role: Role.Student,
    status: 'active',
  }).select('name photoPublicId');
  const userById = new Map(users.map((u) => [u.id as string, u]));

  const classOrder = new Map(ctx.classes.map((c, i) => [c.id, i]));
  const className = new Map(ctx.classes.map((c) => [c.id, c.name]));
  const collator = new Intl.Collator('en', { sensitivity: 'base', numeric: true });

  return enrolments
    .flatMap((e) => {
      const user = userById.get(String(e.studentUserId));
      if (!user) return [];
      return [{ classId: String(e.classId), name: user.name, photoUrl: photoUrl(user.photoPublicId, 'board') }];
    })
    .sort((a, b) => (classOrder.get(a.classId) ?? 0) - (classOrder.get(b.classId) ?? 0) || collator.compare(a.name, b.name))
    .slice(0, BOARD_EVERYONE_MAX)
    .map((s) => ({ name: s.name, className: className.get(s.classId) ?? '', photoUrl: s.photoUrl }));
}

/** The newest achievements earned by students of the board's classes. */
export async function boardAchievements(schoolId: string, userId: string) {
  const ctx = await loadContext(schoolId, userId);
  if (!ctx.yearId || ctx.classes.length === 0) return [];
  const enrolments = await EnrollmentModel.find({
    schoolId,
    academicYearId: ctx.yearId,
    classId: { $in: ctx.classes.map((c) => c.id) },
    endedAt: null,
  }).select('studentUserId classId');
  const classByStudent = new Map(enrolments.map((e) => [String(e.studentUserId), String(e.classId)]));

  const earned = await StudentAchievementModel.find({ schoolId, studentUserId: { $in: enrolments.map((e) => e.studentUserId) } })
    .sort({ awardedAt: -1 })
    .limit(ACHIEVEMENT_COUNT);
  const users = await UserModel.find({ _id: { $in: earned.map((a) => a.studentUserId) } }).select('name photoPublicId');
  const nameById = new Map(users.map((u) => [u.id as string, u.name]));
  const photoById = new Map(users.map((u) => [u.id as string, photoUrl(u.photoPublicId, 'board')]));
  const className = new Map(ctx.classes.map((c) => [c.id, c.name]));
  const catalogue = new Map<string, (typeof ACHIEVEMENTS)[number]>(ACHIEVEMENTS.map((a) => [a.key, a]));

  return earned.flatMap((a) => {
    const def = catalogue.get(a.key);
    if (!def) return [];
    return [
      {
        name: nameById.get(String(a.studentUserId)) ?? '',
        photoUrl: photoById.get(String(a.studentUserId)) ?? null,
        className: className.get(classByStudent.get(String(a.studentUserId)) ?? '') ?? '',
        title: def.title,
        description: def.description,
        awardedAt: a.awardedAt,
      },
    ];
  });
}
