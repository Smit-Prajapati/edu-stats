import { Gift, Pencil, Plus, Power, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import {
  Badge,
  Button,
  CheckboxFilter,
  ConfirmModal,
  DataTable,
  EmptyState,
  IconCell,
  PageHeader,
  RowActions,
  RowMenu,
  Stack,
  StatusBadge,
  type DataColumn,
  type FilterOption,
} from '@/components/common';
import { RewardModal } from '@/components/rewards/RewardModal';
import { useCheckboxFilter } from '@/hooks/useCheckboxFilter';
import { useTableState } from '@/hooks/useTableState';
import { normalizeError } from '@/services/api/apiError';
import { notificationService } from '@/services/notifications/notificationService';
import type { RewardItem } from '@/types/domain';
import { pointsText, stockText } from '@/utils/rewards';
import { useRewardActive, useRewardsPageData } from './useRewardsPageData';

const STATUS_OPTIONS: FilterOption[] = [
  { value: 'active', label: 'On' },
  { value: 'inactive', label: 'Switched off' },
];

/** The rewards the school offers in exchange for points. Switched-off rewards are hidden from students. */
export default function RewardsPage() {
  const table = useTableState({ sort: { id: 'name', order: 'asc' } });
  const statusFilter = useCheckboxFilter(STATUS_OPTIONS, table.resetPage);
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<RewardItem | null>(null);
  const [switchingOff, setSwitchingOff] = useState<RewardItem | null>(null);

  const { rewards, total, isLoading, error, refetch } = useRewardsPageData(table, statusFilter.param);
  const setActive = useRewardActive();

  const addButton = (
    <Button size="sm" startIcon={<Plus size={18} />} onClick={() => setAdding(true)}>
      Add reward
    </Button>
  );

  const columns: DataColumn<RewardItem>[] = [
    {
      id: 'name',
      header: 'Reward',
      sortable: true,
      cell: (r) => <IconCell icon={<Gift size={18} />} title={r.name} subtitle={r.description || undefined} />,
    },
    { id: 'cost', header: 'Cost', width: '8rem', sortable: true, cell: (r) => pointsText(r.cost) },
    { id: 'stock', header: 'Stock', width: '9rem', sortable: true, hideBelow: 'sm', cell: (r) => stockText(r.stock) },
    {
      id: 'approval',
      header: 'Approval',
      width: '9rem',
      hideBelow: 'md',
      cell: (r) => <Badge tone={r.requiresApproval ? 'accent' : 'neutral'}>{r.requiresApproval ? 'Required' : 'Not needed'}</Badge>,
    },
    {
      id: 'status',
      header: 'Status',
      width: '9rem',
      filter: <CheckboxFilter {...statusFilter.bind('Status')} />,
      cell: (r) => <StatusBadge status={r.active ? 'active' : 'inactive'} />,
    },
    {
      id: 'actions',
      header: '',
      width: '4rem',
      align: 'right',
      cell: (r) => (
        <RowActions>
          <RowMenu
            label={`Actions for ${r.name}`}
            items={[
              { label: 'Edit', icon: <Pencil size={16} />, onSelect: () => setEditing(r) },
              r.active
                ? { label: 'Switch off…', icon: <Power size={16} />, onSelect: () => setSwitchingOff(r) }
                : {
                    label: 'Switch on',
                    icon: <RotateCcw size={16} />,
                    onSelect: () =>
                      setActive.mutate(
                        { id: r.id, active: true },
                        {
                          onSuccess: () => notificationService.show('success', `${r.name} is on again.`),
                          onError: (e) => notificationService.error(normalizeError(e)),
                        },
                      ),
                  },
            ]}
          />
        </RowActions>
      ),
    },
  ];

  const filtered = table.search.trim() !== '' || statusFilter.isFiltered;

  return (
    <Stack gap={5}>
      <PageHeader title="Rewards" breadcrumbs={[{ label: 'Dashboard', to: '/' }, { label: 'Rewards' }]} action={addButton} />

      <DataTable
        label="Rewards"
        columns={columns}
        rows={rewards}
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
        search={{ label: 'Search rewards', placeholder: 'Search by name', value: table.search, onChange: table.setSearch }}
        empty={
          <EmptyState
            title={filtered ? 'No rewards match' : 'No rewards yet'}
            description={
              filtered
                ? 'Try a different search or filter.'
                : 'Add something students can spend their points on, such as a homework pass. You choose the cost, how many there are and whether each request needs approval.'
            }
            action={filtered ? undefined : addButton}
          />
        }
      />

      <RewardModal open={adding} onClose={() => setAdding(false)} />
      <RewardModal open={editing !== null} reward={editing} onClose={() => setEditing(null)} />

      <ConfirmModal
        open={switchingOff !== null}
        title="Switch this reward off?"
        message={`Students will no longer see "${switchingOff?.name ?? 'it'}". Requests already made stay as they are, and you can switch it on again later.`}
        confirmLabel="Switch off"
        danger
        loading={setActive.isPending}
        error={setActive.error ? normalizeError(setActive.error).message : undefined}
        onConfirm={() =>
          switchingOff &&
          setActive.mutate(
            { id: switchingOff.id, active: false },
            {
              onSuccess: () => {
                notificationService.show('success', `${switchingOff.name} is switched off.`);
                setSwitchingOff(null);
              },
            },
          )
        }
        onClose={() => {
          setActive.reset();
          setSwitchingOff(null);
        }}
      />
    </Stack>
  );
}
