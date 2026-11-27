import { Types } from 'mongoose';
import { z } from 'zod';
import { Role } from '../../common/constants/roles';
import { AppError } from '../../common/errors/AppError';
import { csvQuery } from '../../common/utils/listFilters';
import { parseObjectId } from '../../common/utils/mongo';
import { escapeRegex, paginationSchema, skipFor, sortQuery, type PageMeta } from '../../common/utils/pagination';
import { resolveYear } from '../academic-years';
import { recordAudit } from '../audit';
import { ClassModel } from '../classes/internal';
import { EnrollmentModel } from '../enrollments';
import { studentContext, type StudentContext } from '../me/me.context';
import { PointTransactionModel, balanceOf, visibleClasses } from '../points';
import { photoUrl } from '../media';
import { UserModel } from '../users';
import { canAfford, firstStatus, shortBy, TRANSITIONS, type RedemptionAction } from './redemption.rules';
import { REDEMPTION_STATUSES, RedemptionModel, RewardModel } from './reward.model';

interface Caller {
  userId: string;
  role: string;
}

const plural = (n: number) => (n === 1 ? 'point' : 'points');

// ── Ledger and stock helpers ────────────────────────────────────────────────

/** Puts a reward back in stock. Unlimited rewards (stock null) have nothing to restore. */
const restoreStock = (schoolId: string, rewardId: Types.ObjectId) =>
  RewardModel.updateOne({ _id: rewardId, schoolId, stock: { $ne: null } }, { $inc: { stock: 1 } });

interface SpendRow {
  schoolId: string;
  yearId: Types.ObjectId;
  classId: Types.ObjectId;
  studentUserId: Types.ObjectId | string;
  redemptionId: Types.ObjectId;
  rewardName: string;
}

const writeSpend = (row: SpendRow, cost: number) =>
  PointTransactionModel.create({
    schoolId: row.schoolId,
    academicYearId: row.yearId,
    studentUserId: row.studentUserId,
    classId: row.classId,
    ruleKey: 'redemption',
    kind: 'redemption',
    points: -cost,
    label: `Redeemed: ${row.rewardName}`,
    redemptionId: row.redemptionId,
  });

/** Gives the points back as a NEW positive row. The spending row is never touched. */
const writeRefund = (row: SpendRow, cost: number, reason: string, actorId: string | null) =>
  PointTransactionModel.create({
    schoolId: row.schoolId,
    academicYearId: row.yearId,
    studentUserId: row.studentUserId,
    classId: row.classId,
    ruleKey: 'redemption',
    kind: 'refund',
    points: cost,
    label: `Refund: ${row.rewardName}`,
    reason,
    redemptionId: row.redemptionId,
    awardedBy: actorId,
  });

// ── Student: redeem and cancel ──────────────────────────────────────────────

/**
 * Spends the student's points on a reward.
 *
 * Race-safety without transactions: the stock is taken with one conditional update (never below zero), then the
 * spending row is written, then the balance is read back. If a parallel request spent the same points first the
 * balance is negative, so this request undoes itself with a refund row and fails. The balance can therefore never
 * stay below zero, and nothing in the ledger is edited or deleted.
 */
export async function redeemReward(schoolId: string, userId: string, rewardId: string) {
  const ctx = await studentContext(schoolId, userId);
  if (!ctx.yearId || !ctx.classId) throw AppError.conflict('You are not in a class this year, so you cannot redeem rewards.');

  const reward = await RewardModel.findOne({ _id: parseObjectId(rewardId, 'Reward'), schoolId, active: true });
  if (!reward) throw AppError.notFound('This reward is not available.');

  const balance = await balanceOf(schoolId, ctx.yearId, userId);
  if (!canAfford(balance, reward.cost)) {
    const missing = shortBy(balance, reward.cost);
    throw AppError.conflict(`You need ${missing} more ${plural(missing)} for this reward.`);
  }

  if (reward.stock !== null) {
    const taken = await RewardModel.findOneAndUpdate({ _id: reward._id, schoolId, active: true, stock: { $gt: 0 } }, { $inc: { stock: -1 } });
    if (!taken) throw AppError.conflict('This reward has run out.');
  }

  const redemptionId = new Types.ObjectId();
  const row: SpendRow = { schoolId, yearId: ctx.yearId, classId: ctx.classId, studentUserId: userId, redemptionId, rewardName: reward.name };
  let spent = false;
  try {
    await writeSpend(row, reward.cost);
    spent = true;
    if ((await balanceOf(schoolId, ctx.yearId, userId)) < 0) {
      throw AppError.conflict('You do not have enough points for this reward any more.');
    }
    const redemption = await RedemptionModel.create({
      _id: redemptionId,
      schoolId,
      rewardId: reward._id,
      rewardName: reward.name,
      studentUserId: userId,
      cost: reward.cost,
      requiresApproval: reward.requiresApproval,
      status: firstStatus(reward.requiresApproval),
    });
    await recordAudit({
      schoolId,
      actorId: userId,
      action: 'redemptions.requested',
      targetType: 'redemption',
      targetId: redemption._id,
      summary: `${ctx.name} redeemed "${reward.name}" for ${reward.cost} ${plural(reward.cost)}`,
    });
    return redemptionDto(redemption);
  } catch (err) {
    if (spent) await writeRefund(row, reward.cost, 'The redemption could not be completed.', null);
    if (reward.stock !== null) await restoreStock(schoolId, reward._id);
    throw err;
  }
}

/** The student changes their mind. Only possible before anyone approved it; the points come straight back. */
export async function cancelOwnRedemption(schoolId: string, userId: string, id: string) {
  const ctx = await studentContext(schoolId, userId);
  const redemptionId = parseObjectId(id, 'Redemption');
  const own = await RedemptionModel.findOne({ _id: redemptionId, schoolId, studentUserId: ctx.userId });
  if (!own) throw AppError.notFound('Redemption not found.');
  const updated = await moveTo(schoolId, own._id, 'cancel', userId, '');
  await settle(updated, 'cancel', own.status, 'You cancelled the request.', null, ctx.userId);
  await recordAudit({
    schoolId,
    actorId: userId,
    action: 'redemptions.cancelled',
    targetType: 'redemption',
    targetId: updated._id,
    summary: `${ctx.name} cancelled the request for "${updated.rewardName}"`,
  });
  return redemptionDto(updated);
}

// ── The status machine, shared by students and staff ────────────────────────

/** One atomic step: it only succeeds if the redemption is still in an allowed status, so nothing is done twice. */
async function moveTo(schoolId: string, id: Types.ObjectId, action: RedemptionAction, actorId: string, reason: string) {
  const rule = TRANSITIONS[action];
  const updated = await RedemptionModel.findOneAndUpdate(
    { _id: id, schoolId, status: { $in: rule.from } },
    { status: rule.to, decidedBy: actorId, decidedAt: new Date(), ...(reason ? { reason } : {}) },
    { returnDocument: 'after' },
  );
  if (!updated) throw AppError.conflict('This request was already handled, so nothing was changed.');
  return updated;
}

/**
 * Gives the points and stock back after a reject / cancel. If that fails the status step is undone, so a
 * redemption is never left "rejected" with the student's points still taken.
 */
async function settle(
  redemption: Awaited<ReturnType<typeof moveTo>>,
  action: RedemptionAction,
  previous: string,
  reason: string,
  staffId: string | null,
  studentId: string,
) {
  if (!TRANSITIONS[action].refunds) return;
  try {
    const spend = await PointTransactionModel.findOne({ redemptionId: redemption._id, kind: 'redemption' });
    if (!spend) throw AppError.conflict('The points for this redemption could not be found.');
    await writeRefund(
      {
        schoolId: String(redemption.schoolId),
        yearId: spend.academicYearId as Types.ObjectId,
        classId: spend.classId as Types.ObjectId,
        studentUserId: studentId,
        redemptionId: redemption._id,
        rewardName: redemption.rewardName,
      },
      redemption.cost,
      reason,
      staffId,
    );
    await restoreStock(String(redemption.schoolId), redemption.rewardId as Types.ObjectId);
  } catch (err) {
    await RedemptionModel.updateOne({ _id: redemption._id, status: TRANSITIONS[action].to }, { status: previous });
    throw err;
  }
}

// ── Staff: approve, reject, hand over ───────────────────────────────────────

/** Teachers only handle students of their own classes; principals and school admins handle everyone. */
async function requireStaffScope(schoolId: string, caller: Caller, studentId: Types.ObjectId) {
  if (caller.role !== Role.Teacher) return;
  const year = await resolveYear(schoolId);
  const classes = await visibleClasses(schoolId, caller, year._id);
  const enrolled = await EnrollmentModel.exists({
    schoolId,
    academicYearId: year._id,
    studentUserId: studentId,
    endedAt: null,
    classId: { $in: classes.map((c) => c._id) },
  });
  if (!enrolled) throw AppError.forbidden('You can only handle rewards for students in your own classes.');
}

export const decisionSchema = z.object({ reason: z.string().trim().max(200).default('') });

const AUDIT = {
  approve: { action: 'redemptions.approved', verb: 'Approved' },
  reject: { action: 'redemptions.rejected', verb: 'Rejected' },
  fulfil: { action: 'redemptions.fulfilled', verb: 'Handed over' },
} as const;

export async function decideRedemption(schoolId: string, caller: Caller, id: string, action: Exclude<RedemptionAction, 'cancel'>, reason: string) {
  const redemptionId = parseObjectId(id, 'Redemption');
  const current = await RedemptionModel.findOne({ _id: redemptionId, schoolId });
  if (!current) throw AppError.notFound('Redemption not found.');
  await requireStaffScope(schoolId, caller, current.studentUserId as Types.ObjectId);
  if (action === 'reject' && reason.length < 3) throw AppError.validation('Give a short reason, the student will see it.');

  const updated = await moveTo(schoolId, redemptionId, action, caller.userId, reason);
  await settle(updated, action, current.status, reason, caller.userId, String(updated.studentUserId));

  const student = await UserModel.findById(updated.studentUserId).select('name username');
  await recordAudit({
    schoolId,
    actorId: caller.userId,
    action: AUDIT[action].action,
    targetType: 'redemption',
    targetId: updated._id,
    summary: `${AUDIT[action].verb} "${updated.rewardName}" for ${student?.username ?? student?.name ?? 'a student'}`,
    reason,
  });
  return redemptionDto(updated);
}

// ── Reads ───────────────────────────────────────────────────────────────────

interface RedemptionRow {
  id: string;
  rewardName: string;
  cost: number;
  requiresApproval: boolean;
  status: string;
  reason: string;
  createdAt: Date;
  decidedAt: Date | null;
}

/** What a student (or a staff row) needs about one redemption. */
export function redemptionDto(r: unknown) {
  const x = r as RedemptionRow;
  return {
    id: String(x.id),
    rewardName: x.rewardName,
    cost: x.cost,
    requiresApproval: x.requiresApproval,
    status: x.status,
    reason: x.reason,
    createdAt: x.createdAt,
    decidedAt: x.decidedAt,
  };
}

export const ownRedemptionsQuery = paginationSchema.pick({ page: true, pageSize: true });

/** The student's own redemptions, newest first. The student comes from the token, never from the request. */
export async function listOwnRedemptions(ctx: StudentContext, { page, pageSize }: z.infer<typeof ownRedemptionsQuery>) {
  const filter = { schoolId: ctx.schoolId, studentUserId: ctx.userId };
  const [rows, total] = await Promise.all([
    RedemptionModel.find(filter).sort({ createdAt: -1, _id: -1 }).skip(skipFor(page, pageSize)).limit(pageSize),
    RedemptionModel.countDocuments(filter),
  ]);
  const meta: PageMeta = { page, pageSize, total };
  return { data: rows.map(redemptionDto), meta };
}

export const redemptionListQuery = paginationSchema.extend({
  /** Comma-separated statuses. Missing = every status. */
  status: csvQuery(z.enum(REDEMPTION_STATUSES)),
  ...sortQuery(['createdAt', 'rewardName', 'cost', 'status'] as const).shape,
});

/** A teacher only handles students of their own classes: the filter for those students, or null when there is no year. */
async function ownStudentsClause(schoolId: string, caller: Caller, year: { _id: Types.ObjectId } | null) {
  if (!year) return null;
  const classes = await visibleClasses(schoolId, caller, year._id);
  const enrolments = await EnrollmentModel.find({
    schoolId,
    academicYearId: year._id,
    classId: { $in: classes.map((c) => c._id) },
    endedAt: null,
  }).select('studentUserId');
  return { studentUserId: { $in: enrolments.map((e) => e.studentUserId) } };
}

/** How many requests are waiting for a decision from this person (all of the school, or a teacher's own students). */
export async function countWaitingRequests(schoolId: string, caller: Caller): Promise<number> {
  const clauses: Record<string, unknown>[] = [{ schoolId: new Types.ObjectId(schoolId) }, { status: 'requested' }];
  if (caller.role === Role.Teacher) {
    const own = await ownStudentsClause(schoolId, caller, await resolveYear(schoolId).catch(() => null));
    if (!own) return 0;
    clauses.push(own);
  }
  return RedemptionModel.countDocuments({ $and: clauses });
}

/** How many of a student's own requests are still open: waiting for a decision, or approved and not handed over yet. */
export const countOwnOpenRequests = (schoolId: string, studentUserId: string) =>
  RedemptionModel.countDocuments({ schoolId, studentUserId, status: { $in: ['requested', 'approved'] } });

/** Redemptions for staff: all of the school for principals/admins, only students of their own classes for teachers. */
export async function listRedemptions(schoolId: string, caller: Caller, query: z.infer<typeof redemptionListQuery>) {
  const { page, pageSize, search, status, sort, order } = query;
  const year = await resolveYear(schoolId).catch(() => null);

  const clauses: Record<string, unknown>[] = [{ schoolId: new Types.ObjectId(schoolId) }];
  if (status?.length) clauses.push({ status: { $in: status } });

  if (caller.role === Role.Teacher) {
    const own = await ownStudentsClause(schoolId, caller, year);
    if (!own) return { data: [], meta: { page, pageSize, total: 0 } as PageMeta };
    clauses.push(own);
  }

  if (search) {
    const pattern = { $regex: escapeRegex(search), $options: 'i' };
    const people = await UserModel.find({ schoolId, role: Role.Student, name: pattern }).select('_id').limit(200);
    clauses.push({ $or: [{ rewardName: pattern }, { studentUserId: { $in: people.map((p) => p._id) } }] });
  }

  const filter = { $and: clauses };
  const orderBy: Record<string, 1 | -1> = sort ? { [sort]: order === 'desc' ? -1 : 1, _id: -1 } : { createdAt: -1, _id: -1 };
  const [rows, total] = await Promise.all([
    RedemptionModel.find(filter).sort(orderBy).collation({ locale: 'en' }).skip(skipFor(page, pageSize)).limit(pageSize),
    RedemptionModel.countDocuments(filter),
  ]);

  const studentIds = rows.map((r) => r.studentUserId);
  const deciderIds = rows.map((r) => r.decidedBy).filter(Boolean);
  const [students, deciders, enrolments] = await Promise.all([
    UserModel.find({ _id: { $in: studentIds } }).select('name username photoPublicId'),
    UserModel.find({ _id: { $in: deciderIds } }).select('name'),
    year ? EnrollmentModel.find({ schoolId, academicYearId: year._id, studentUserId: { $in: studentIds } }).select('studentUserId classId') : [],
  ]);
  const classes = await ClassModel.find({ schoolId, _id: { $in: enrolments.map((e) => e.classId) } }).select('name');
  const className = new Map(classes.map((c) => [String(c._id), c.name]));
  const classOf = new Map(enrolments.map((e) => [String(e.studentUserId), className.get(String(e.classId)) ?? '']));
  const studentById = new Map(students.map((s) => [String(s._id), s]));
  const deciderName = new Map(deciders.map((d) => [String(d._id), d.name]));

  const meta: PageMeta = { page, pageSize, total };
  return {
    data: rows.map((r) => ({
      ...redemptionDto(r),
      studentName: studentById.get(String(r.studentUserId))?.name ?? 'Unknown student',
      studentPhotoUrl: photoUrl(studentById.get(String(r.studentUserId))?.photoPublicId, 'thumb'),
      className: classOf.get(String(r.studentUserId)) ?? '',
      decidedByName: r.decidedBy ? (deciderName.get(String(r.decidedBy)) ?? '') : '',
    })),
    meta,
  };
}
