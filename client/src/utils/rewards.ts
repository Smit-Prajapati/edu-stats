import type { RedemptionStatus } from '@/types/domain';

export type StatusTone = 'accent' | 'neutral' | 'success' | 'danger';

/** How a redemption is described to students and staff. A reward that needed no approval is simply "ready". */
export function redemptionLook(status: RedemptionStatus, requiresApproval: boolean): { label: string; tone: StatusTone } {
  switch (status) {
    case 'requested':
      return { label: 'Waiting for approval', tone: 'accent' };
    case 'approved':
      return { label: requiresApproval ? 'Approved: to be handed over' : 'Ready to be handed over', tone: 'accent' };
    case 'fulfilled':
      return { label: 'Handed over', tone: 'success' };
    case 'rejected':
      return { label: 'Not approved', tone: 'danger' };
    case 'cancelled':
      return { label: 'Cancelled', tone: 'neutral' };
  }
}

/** The student can still change their mind until somebody approves the request. */
export const canCancel = (status: RedemptionStatus): boolean => status === 'requested';

export type StaffAction = 'approve' | 'reject' | 'fulfil';

/** What staff can still do with a redemption: finished ones (handed over, rejected, cancelled) have nothing left. */
export function staffActions(status: RedemptionStatus): StaffAction[] {
  if (status === 'requested') return ['approve', 'reject'];
  if (status === 'approved') return ['fulfil', 'reject'];
  return [];
}

/** Where a student stands on a reward: whether they can have it now, or how far away it is. */
export function affordability(balance: number, cost: number): { canAfford: boolean; missing: number; progress: number } {
  const missing = Math.max(0, cost - balance);
  return { canAfford: missing === 0, missing, progress: cost <= 0 ? 100 : Math.min(100, Math.round((balance / cost) * 100)) };
}

/** "Unlimited" / "Out of stock" / "3 left". */
export function stockText(stock: number | null): string {
  if (stock === null) return 'Unlimited';
  return stock <= 0 ? 'Out of stock' : `${stock} left`;
}

export const pointsText = (points: number): string => `${points} ${points === 1 ? 'point' : 'points'}`;

/** A percentage with at most one decimal ("82", "82.5"), or a dash when there is none. */
export const percentText = (value: number | null): string => (value === null ? '–' : `${Math.round(value * 10) / 10}%`);
