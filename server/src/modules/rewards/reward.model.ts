import { Schema, model, type InferSchemaType } from 'mongoose';

/** What a school offers in exchange for points. Editing a reward never changes redemptions already made. */
const rewardSchema = new Schema(
  {
    schoolId: { type: Schema.Types.ObjectId, ref: 'School', required: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, trim: true, default: '' },
    /** Whole points a student pays. */
    cost: { type: Number, required: true, min: 1 },
    /** How many are left. null = unlimited. */
    stock: { type: Number, default: null, min: 0 },
    /** Set per reward: when true a teacher or principal must approve before the reward is handed over. */
    requiresApproval: { type: Boolean, default: false },
    /** Switched off rewards are hidden from students but kept for the history. */
    active: { type: Boolean, default: true },
  },
  { timestamps: true },
);
rewardSchema.index({ schoolId: 1, name: 1 }, { unique: true });
rewardSchema.index({ schoolId: 1, active: 1 });

export type RewardDoc = InferSchemaType<typeof rewardSchema>;
export const RewardModel = model('Reward', rewardSchema);

export const REDEMPTION_STATUSES = ['requested', 'approved', 'rejected', 'fulfilled', 'cancelled'] as const;
export type RedemptionStatus = (typeof REDEMPTION_STATUSES)[number];

/**
 * A student's request for a reward. The points are taken (a negative ledger row) when the request is made, so a
 * student cannot spend the same points twice; rejecting or cancelling writes a refund row. Name and cost are
 * copied here so history stays true even if the reward is later edited or switched off.
 */
const redemptionSchema = new Schema(
  {
    schoolId: { type: Schema.Types.ObjectId, ref: 'School', required: true },
    rewardId: { type: Schema.Types.ObjectId, ref: 'Reward', required: true },
    rewardName: { type: String, required: true },
    studentUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    cost: { type: Number, required: true, min: 1 },
    requiresApproval: { type: Boolean, required: true },
    status: { type: String, enum: REDEMPTION_STATUSES, required: true },
    /** Who approved, rejected or handed it over last. */
    decidedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    decidedAt: { type: Date, default: null },
    /** Why it was rejected (required) or any note on the decision. */
    reason: { type: String, default: '' },
  },
  { timestamps: true },
);
redemptionSchema.index({ schoolId: 1, status: 1, createdAt: -1 });
redemptionSchema.index({ studentUserId: 1, createdAt: -1 });

export type RedemptionDoc = InferSchemaType<typeof redemptionSchema>;
export const RedemptionModel = model('RewardRedemption', redemptionSchema);
