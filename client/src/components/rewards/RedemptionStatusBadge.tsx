import { Badge } from '@/components/common';
import type { RedemptionStatus } from '@/types/domain';
import { redemptionLook } from '@/utils/rewards';

/** Status pill for a redemption (waiting, approved, handed over, not approved, cancelled). */
export function RedemptionStatusBadge({ status, requiresApproval }: { status: RedemptionStatus; requiresApproval: boolean }) {
  const look = redemptionLook(status, requiresApproval);
  return <Badge tone={look.tone}>{look.label}</Badge>;
}
