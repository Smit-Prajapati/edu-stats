import { useState } from 'react';
import { Button, ConfirmModal, DataTable, EmptyState, Stack, Text, type DataColumn } from '@/components/common';
import { RedemptionStatusBadge } from '@/components/rewards/RedemptionStatusBadge';
import { useCancelRedemption, useStudentRedemptions } from '@/pages/student/useStudentData';
import type { TableState } from '@/hooks/useTableState';
import { normalizeError } from '@/services/api/apiError';
import { notificationService } from '@/services/notifications/notificationService';
import type { Redemption } from '@/types/domain';
import { canCancel, pointsText } from '@/utils/rewards';

const formatDate = (iso: string) => new Date(iso).toLocaleDateString(undefined, { dateStyle: 'medium' });

/** A student's own redemptions, with "Cancel" while a request is still waiting for approval. */
export function MyRedemptionsTable({ table }: { table: TableState }) {
  const { data, isLoading, error, refetch } = useStudentRedemptions(table);
  const cancel = useCancelRedemption();
  const [cancelling, setCancelling] = useState<Redemption | null>(null);

  const columns: DataColumn<Redemption>[] = [
    {
      id: 'reward',
      header: 'Reward',
      cell: (r) => (
        <Stack gap={0}>
          <Text weight="medium" tone="strong" truncate>
            {r.rewardName}
          </Text>
          {r.status === 'rejected' && r.reason && (
            <Text variant="caption" tone="danger" truncate>
              {r.reason}
            </Text>
          )}
        </Stack>
      ),
    },
    { id: 'cost', header: 'Cost', width: '8rem', hideBelow: 'sm', cell: (r) => pointsText(r.cost) },
    { id: 'date', header: 'Asked on', width: '9rem', hideBelow: 'md', cell: (r) => formatDate(r.createdAt) },
    { id: 'status', header: 'Status', width: '14rem', cell: (r) => <RedemptionStatusBadge status={r.status} requiresApproval={r.requiresApproval} /> },
    {
      id: 'actions',
      header: '',
      width: '7rem',
      align: 'right',
      cell: (r) =>
        canCancel(r.status) ? (
          <Button size="sm" variant="secondary" onClick={() => setCancelling(r)}>
            Cancel
          </Button>
        ) : null,
    },
  ];

  return (
    <>
      <DataTable
        label="My rewards"
        columns={columns}
        rows={data?.data ?? []}
        loading={isLoading}
        error={Boolean(error) && !data}
        onRetry={() => void refetch()}
        total={data?.meta.total ?? 0}
        page={table.page}
        pageSize={table.pageSize}
        onPageChange={table.setPage}
        onPageSizeChange={table.setPageSize}
        empty={<EmptyState title="Nothing redeemed yet" description="Rewards you ask for show up here, with where each one stands." />}
      />
      <ConfirmModal
        open={cancelling !== null}
        title="Cancel this request?"
        message={`Your ${cancelling ? pointsText(cancelling.cost) : 'points'} for "${cancelling?.rewardName ?? ''}" come straight back.`}
        confirmLabel="Cancel the request"
        loading={cancel.isPending}
        error={cancel.error ? normalizeError(cancel.error).message : undefined}
        onConfirm={() =>
          cancelling &&
          cancel.mutate(cancelling.id, {
            onSuccess: () => {
              notificationService.show('success', 'Request cancelled. Your points are back.');
              setCancelling(null);
            },
          })
        }
        onClose={() => {
          cancel.reset();
          setCancelling(null);
        }}
      />
    </>
  );
}
