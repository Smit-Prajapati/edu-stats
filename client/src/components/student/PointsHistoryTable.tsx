import { DataTable, EmptyState, Stack, Text, type DataColumn } from '@/components/common';
import { useStudentPointsHistory } from '@/pages/student/useStudentData';
import type { TableState } from '@/hooks/useTableState';
import type { PointTransaction } from '@/types/domain';
import { signedPoints } from '@/utils/points';

const formatDate = (iso: string) => new Date(iso).toLocaleDateString(undefined, { dateStyle: 'medium' });

const COLUMNS: DataColumn<PointTransaction>[] = [
  { id: 'date', header: 'Date', width: '9rem', cell: (t) => formatDate(t.createdAt) },
  {
    id: 'what',
    header: 'What',
    cell: (t) => {
      const detail = [t.testName, t.reason].filter(Boolean).join(' · ');
      return (
        <Stack gap={0}>
          <Text weight="medium" tone="strong" truncate>
            {t.label}
          </Text>
          {detail && (
            <Text variant="caption" tone="muted" truncate>
              {detail}
            </Text>
          )}
        </Stack>
      );
    },
  },
  {
    id: 'points',
    header: 'Points',
    width: '7rem',
    align: 'right',
    cell: (t) => (
      <Text weight="semibold" tone={t.points < 0 ? 'danger' : 'success'} component="span">
        {signedPoints(t.points)}
      </Text>
    ),
  },
];

/** Every point earned, spent or given back, newest first. */
export function PointsHistoryTable({ table }: { table: TableState }) {
  const { data, isLoading, error, refetch } = useStudentPointsHistory(table);
  return (
    <DataTable
      label="My points history"
      columns={COLUMNS}
      rows={data?.data ?? []}
      loading={isLoading}
      error={Boolean(error) && !data}
      onRetry={() => void refetch()}
      total={data?.meta.total ?? 0}
      page={table.page}
      pageSize={table.pageSize}
      onPageChange={table.setPage}
      onPageSizeChange={table.setPageSize}
      empty={<EmptyState title="No points yet" description="Points appear here when results are published or a teacher awards you some." />}
    />
  );
}
