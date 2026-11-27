import { CalendarClock } from 'lucide-react';
import { Badge, DataTable, EmptyState, IconCell, Stack, Text, type DataColumn } from '@/components/common';
import type { TableState } from '@/hooks/useTableState';
import { useStudentUpcomingTests } from '@/pages/student/useStudentData';
import type { UpcomingTest } from '@/types/domain';
import { notesText, testTypeText, whenText } from '@/utils/upcoming';

const formatDate = (iso: string) => new Date(iso).toLocaleDateString(undefined, { dateStyle: 'medium', timeZone: 'UTC' });

const COLUMNS: DataColumn<UpcomingTest>[] = [
  {
    id: 'test',
    header: 'Test',
    cell: (t) => <IconCell icon={<CalendarClock size={18} />} title={t.name} subtitle={t.subjectName} />,
  },
  {
    id: 'date',
    header: 'Date',
    width: '12rem',
    cell: (t) => (
      <Stack gap={0}>
        <Text weight="medium" tone="strong">
          {formatDate(t.date)}
        </Text>
        <Text variant="caption" tone="muted">
          {whenText(t.date)}
        </Text>
      </Stack>
    ),
  },
  { id: 'type', header: 'Type', width: '9rem', hideBelow: 'md', cell: (t) => <Badge tone="neutral">{testTypeText(t)}</Badge> },
  { id: 'max', header: 'Out of', width: '6rem', hideBelow: 'sm', cell: (t) => t.maxMarks },
  { id: 'notes', header: 'Notes', hideBelow: 'lg', cell: (t) => notesText(t) },
];

/** Every upcoming test of the student's class that is not published yet, soonest first. */
export function UpcomingTestsTable({ table }: { table: TableState }) {
  const { data, isLoading, error, refetch } = useStudentUpcomingTests(table);
  return (
    <DataTable
      label="Upcoming tests"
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
      empty={<EmptyState title="No upcoming tests" description="Tests your teachers add for your class show up here." />}
    />
  );
}
