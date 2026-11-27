import type { RedemptionStatus } from './reward.model';

/** Who may move a redemption to which status, from which. Pure, so the rules are easy to test. */
export type RedemptionAction = 'approve' | 'reject' | 'fulfil' | 'cancel';

export const TRANSITIONS: Record<RedemptionAction, { from: RedemptionStatus[]; to: RedemptionStatus; refunds: boolean }> = {
  /** Staff accept a request that needed approval. The points stay spent. */
  approve: { from: ['requested'], to: 'approved', refunds: false },
  /** Staff say no (also possible after approval, before hand-over): the points go back and the reward is back in stock. A reason is required. */
  reject: { from: ['requested', 'approved'], to: 'rejected', refunds: true },
  /** Staff hand the reward over. */
  fulfil: { from: ['approved'], to: 'fulfilled', refunds: false },
  /** The student changes their mind before anyone has approved it. */
  cancel: { from: ['requested'], to: 'cancelled', refunds: true },
};

/** A reward that needs no approval is ready to hand over straight away; others wait for a decision. */
export const firstStatus = (requiresApproval: boolean): RedemptionStatus => (requiresApproval ? 'requested' : 'approved');

export const canAfford = (balance: number, cost: number): boolean => balance >= cost;

/** "5 more points" for the message shown when a student cannot afford a reward. */
export const shortBy = (balance: number, cost: number): number => Math.max(0, cost - balance);
