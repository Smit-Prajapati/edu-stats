import { Schema, model, type InferSchemaType } from 'mongoose';

/** One configuration document per school. Missing = the defaults in `points.rules.ts`. */
const pointSettingsSchemaDoc = new Schema(
  {
    schoolId: { type: Schema.Types.ObjectId, ref: 'School', required: true, unique: true },
    participation: { type: Schema.Types.Mixed, required: true },
    bands: { type: Schema.Types.Mixed, required: true },
    rankBonus: { type: Schema.Types.Mixed, required: true },
    improvement: { type: Schema.Types.Mixed, required: true },
    updatedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true },
);
export const PointSettingsModel = model('PointSettings', pointSettingsSchemaDoc);

/**
 * auto = awarded for a published test · correction = difference after a corrected result · manual = a teacher's
 * award or deduction · redemption = points spent on a reward · refund = points given back (rejected / cancelled) ·
 * carry_over = the unspent balance moved into a new academic year (year-end promotion).
 */
export const TRANSACTION_KINDS = ['auto', 'correction', 'manual', 'redemption', 'refund', 'carry_over'] as const;

/** Not earning: these never count towards leaderboards or "points earned", only towards the spendable balance. */
export const SPENDING_KINDS = ['redemption', 'refund', 'carry_over'] as const;

/**
 * The points ledger. APPEND-ONLY: rows are never updated or deleted, and a changed result or a mistaken
 * award is fixed by a new row (kind "correction" / a negative manual row). Rule changes are not retroactive
 * because every row stores the points it granted.
 */
const pointTransactionSchema = new Schema(
  {
    schoolId: { type: Schema.Types.ObjectId, ref: 'School', required: true },
    academicYearId: { type: Schema.Types.ObjectId, ref: 'AcademicYear', required: true },
    studentUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    /** The class when the points were earned (the current class is looked up from enrolments). */
    classId: { type: Schema.Types.ObjectId, ref: 'Class', required: true },
    testId: { type: Schema.Types.ObjectId, ref: 'Test', default: null },
    /** participation | band | rank | improvement | manual */
    ruleKey: { type: String, required: true },
    kind: { type: String, enum: TRANSACTION_KINDS, required: true },
    /** Whole points; negative for deductions and corrections that remove points. */
    points: { type: Number, required: true },
    label: { type: String, required: true },
    reason: { type: String, default: '' },
    awardedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    /** The reward redemption a "redemption" or "refund" row belongs to. */
    redemptionId: { type: Schema.Types.ObjectId, ref: 'RewardRedemption', default: null },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
pointTransactionSchema.index({ schoolId: 1, academicYearId: 1, studentUserId: 1, createdAt: -1 });
pointTransactionSchema.index({ testId: 1, studentUserId: 1, ruleKey: 1 });
pointTransactionSchema.index({ redemptionId: 1 }, { sparse: true });
export const PointTransactionModel = model('PointTransaction', pointTransactionSchema);
export type PointTransactionDoc = InferSchemaType<typeof pointTransactionSchema>;

/** Earned achievements. Never revoked automatically, even if a later correction lowers a score. */
const studentAchievementSchema = new Schema(
  {
    schoolId: { type: Schema.Types.ObjectId, ref: 'School', required: true },
    studentUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    key: { type: String, required: true },
    testId: { type: Schema.Types.ObjectId, ref: 'Test', default: null },
    awardedAt: { type: Date, default: Date.now },
  },
  { versionKey: false },
);
studentAchievementSchema.index({ studentUserId: 1, key: 1 }, { unique: true });
studentAchievementSchema.index({ schoolId: 1, key: 1 });
export const StudentAchievementModel = model('StudentAchievement', studentAchievementSchema);
