import { Badge } from '@/components/common';
import { displayStatus } from '@/utils/marksPending';

/** Draft, Marks pending (a draft whose date has passed) or Published. */
export function TestStatusBadge({ test }: { test: { status: string; date: string } }) {
  const status = displayStatus(test);
  if (status === 'pending') return <Badge tone="warning">Marks pending</Badge>;
  if (status === 'published') return <Badge tone="success">Published</Badge>;
  return <Badge tone="neutral">Draft</Badge>;
}
