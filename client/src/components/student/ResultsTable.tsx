import { ClipboardList } from 'lucide-react';
import { Badge, DataTable, EmptyState, IconCell, Text, type DataColumn } from '@/components/common';
import { useStudentResults } from '@/pages/student/useStudentData';
import type { TableState } from '@/hooks/useTableState';
import type { StudentResult } from '@/types/domain';
import { percentText } from '@/utils/rewards';

const formatDate = (iso: string) => new Date(iso).toLocaleDateString(undefined, { dateStyle: 'medium' });

const marksText = (r: StudentResult) =>
  r.status === 'present' && r.marks !== null ? `${r.marks} / ${r.maxMarks}` : r.status === 'absent' ? 'Absent' : 'Not evaluated';

const COLUMNS: DataColumn<StudentResult>[] = [
  {
    id: 'test',
    header: 'Test',
    cell: (r) => <IconCell icon={<ClipboardList size={18} />} title={r.name} subtitle={r.subjectName} />,
  },
  { id: 'date', header: 'Date', width: '9rem', hideBelow: 'sm', cell: (r) => formatDate(r.date) },
  {
    id: 'marks',
    header: 'Marks',
    width: '9rem',
    cell: (r) => (
      <Text weight="semibold" tone={r.status === 'present' ? 'strong' : 'muted'} component="span">
        {marksText(r)}
      </Text>
    ),
  },
  { id: 'percentage', header: 'Score', width: '6rem', hideBelow: 'sm', cell: (r) => percentText(r.percentage) },
  {
    id: 'rank',
    header: 'Class place',
    width: '8rem',
    hideBelow: 'md',
    // Only shown when it is a good place: a student is never shown a low rank.
    cell: (r) => (r.rank === null ? '' : <Badge tone={r.rank <= 3 ? 'accent' : 'neutral'}>{r.rank}</Badge>),
  },
];

interface Props {
  table: TableState;
  /** Home page: a short list with no paging footer. */
  compact?: boolean;
}

/** A student's own published results. Marks are only ever their own. */
export function ResultsTable({ table, compact = false }: Props) {
  const { data, isLoading, error, refetch } = useStudentResults(table);
  return (
    <DataTable
      label="My results"
      columns={COLUMNS}
      rows={data?.data ?? []}
      loading={isLoading}
      error={Boolean(error) && !data}
      onRetry={() => void refetch()}
      {...(compact
        ? {}
        : {
            total: data?.meta.total ?? 0,
            page: table.page,
            pageSize: table.pageSize,
            onPageChange: table.setPage,
            onPageSizeChange: table.setPageSize,
          })}
      empty={<EmptyState title="No results yet" description="Your marks appear here once your teacher publishes a test." />}
    />
  );
}
