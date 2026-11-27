import { Gift, X } from 'lucide-react';
import { useState } from 'react';
import {
  Button,
  CheckboxFilter,
  DataTable,
  EmptyState,
  IconCell,
  PageHeader,
  PersonCell,
  RowActions,
  RowMenu,
  Stack,
  Text,
  type DataColumn,
  type FilterOption,
} from '@/components/common';
import { RedemptionStatusBadge } from '@/components/rewards/RedemptionStatusBadge';
import { RejectRedemptionModal } from '@/components/rewards/RejectRedemptionModal';
import { useCheckboxFilter } from '@/hooks/useCheckboxFilter';
import { useTableState } from '@/hooks/useTableState';
import { normalizeError } from '@/services/api/apiError';
import { notificationService } from '@/services/notifications/notificationService';
import type { StaffRedemption } from '@/types/domain';
import { pointsText, staffActions } from '@/utils/rewards';
import { useDecideRedemption, useRedemptionsPageData } from './useRedemptionsPageData';

const STATUS_OPTIONS: FilterOption[] = [
  { value: 'requested', label: 'Waiting for approval' },
  { value: 'approved', label: 'To hand over' },
  { value: 'fulfilled', label: 'Handed over' },
  { value: 'rejected', label: 'Not approved' },
  { value: 'cancelled', label: 'Cancelled' },
];

const formatDate = (iso: string) => new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });

/** The reward requests of students: approve, reject (with a reason) and mark as handed over. */
export default function RedemptionsPage() {
  const table = useTableState({ sort: { id: 'createdAt', order: 'desc' } });
  const statusFilter = useCheckboxFilter(STATUS_OPTIONS, table.resetPage);
  const [rejecting, setRejecting] = useState<StaffRedemption | null>(null);

  const { redemptions, total, isLoading, error, refetch } = useRedemptionsPageData(table, statusFilter.param);
  const decide = useDecideRedemption();

  const run = (r: StaffRedemption, decision: 'approve' | 'fulfil') =>
    decide.mutate(
      { id: r.id, decision },
      {
        onSuccess: () => notificationService.show('success', decision === 'approve' ? 'Approved.' : 'Marked as handed over.'),
        onError: (e) => notificationService.error(normalizeError(e)),
      },
    );

  const columns: DataColumn<StaffRedemption>[] = [
    {
      id: 'student',
      header: 'Student',
      cell: (r) => (
        <PersonCell
          name={r.studentName}
          photoUrl={r.studentPhotoUrl}
          badge={
            r.className ? (
              <Text variant="caption" tone="muted" truncate>
                {r.className}
              </Text>
            ) : undefined
          }
        />
      ),
    },
    {
      id: 'rewardName',
      header: 'Reward',
      sortable: true,
      cell: (r) => <IconCell icon={<Gift size={18} />} title={r.rewardName} subtitle={pointsText(r.cost)} />,
    },
    {
      id: 'status',
      header: 'Status',
      width: '13rem',
      filter: <CheckboxFilter {...statusFilter.bind('Status')} />,
      cell: (r) => (
        <Stack gap={1}>
          <RedemptionStatusBadge status={r.status} requiresApproval={r.requiresApproval} />
          <Text variant="caption" tone="muted" truncate>
            {r.status === 'rejected' && r.reason ? r.reason : `Asked ${formatDate(r.createdAt)}`}
          </Text>
        </Stack>
      ),
    },
    {
      id: 'actions',
      header: '',
      width: '15rem',
      align: 'right',
      cell: (r) => {
        const actions = staffActions(r.status);
        return (
          <RowActions>
            {actions.includes('approve') && (
              <Button size="sm" disabled={decide.isPending} onClick={() => run(r, 'approve')}>
                Approve
              </Button>
            )}
            {actions.includes('fulfil') && (
              <Button size="sm" disabled={decide.isPending} onClick={() => run(r, 'fulfil')}>
                Hand over
              </Button>
            )}
            {actions.includes('reject') && (
              <RowMenu
                label={`More actions for ${r.studentName}`}
                items={[{ label: 'Reject…', icon: <X size={16} />, onSelect: () => setRejecting(r) }]}
              />
            )}
          </RowActions>
        );
      },
    },
  ];

  const filtered = table.search.trim() !== '' || statusFilter.isFiltered;

  return (
    <Stack gap={5}>
      <PageHeader title="Reward requests" breadcrumbs={[{ label: 'Dashboard', to: '/' }, { label: 'Reward requests' }]} />

      <DataTable
        label="Reward requests"
        columns={columns}
        rows={redemptions}
        loading={isLoading}
        error={Boolean(error)}
        onRetry={() => void refetch()}
        total={total}
        page={table.page}
        pageSize={table.pageSize}
        onPageChange={table.setPage}
        onPageSizeChange={table.setPageSize}
        sort={table.sort}
        onSortChange={table.setSort}
        search={{ label: 'Search requests', placeholder: 'Search by student or reward', value: table.search, onChange: table.setSearch }}
        empty={
          <EmptyState
            title={filtered ? 'No requests match' : 'No requests yet'}
            description={filtered ? 'Try a different search or filter.' : 'When students redeem a reward it shows up here.'}
          />
        }
      />

      <RejectRedemptionModal target={rejecting} onClose={() => setRejecting(null)} />
    </Stack>
  );
}
