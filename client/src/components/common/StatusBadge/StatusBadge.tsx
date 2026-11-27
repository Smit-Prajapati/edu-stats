import { Badge } from '../Badge/Badge';

const LOOK = {
  active: { tone: 'success', label: 'Active' },
  inactive: { tone: 'neutral', label: 'Inactive' },
  invited: { tone: 'accent', label: 'Invited' },
  pending: { tone: 'accent', label: 'Pending' },
  suspended: { tone: 'danger', label: 'Suspended' },
  draft: { tone: 'neutral', label: 'Draft' },
  published: { tone: 'success', label: 'Published' },
} as const;

/** Status pill for tables (accounts, schools, tests). Unknown values show as neutral text. */
export function StatusBadge({ status }: { status: string }) {
  const look = LOOK[status as keyof typeof LOOK];
  return <Badge tone={look?.tone ?? 'neutral'}>{look?.label ?? status}</Badge>;
}
