import { useQuery } from '@tanstack/react-query';
import { History } from 'lucide-react';
import { CheckboxFilter, DataTable, EmptyState, IconCell, PageHeader, Stack, type DataColumn, type FilterOption } from '@/components/common';
import { useCheckboxFilter } from '@/hooks/useCheckboxFilter';
import { useTableState } from '@/hooks/useTableState';
import { auditKeys, testsApi } from '@/services/tests/testsApi';
import type { AuditItem } from '@/types/domain';

/** Every action the log records, with a readable name. Keep in step with `recordAudit` calls on the server. */
const ACTION_OPTIONS: FilterOption[] = [
  { value: 'results.published', label: 'Results published' },
  { value: 'results.corrected', label: 'Marks corrected' },
  { value: 'credentials.viewed', label: 'Login details viewed' },
  { value: 'teacher.updated', label: 'Teacher edited' },
  { value: 'teacher.deactivated', label: 'Teacher deactivated' },
  { value: 'teacher.reactivated', label: 'Teacher reactivated' },
  { value: 'teacher.deleted', label: 'Teacher deleted' },
  { value: 'student.updated', label: 'Student edited' },
  { value: 'student.deactivated', label: 'Student deactivated' },
  { value: 'student.reactivated', label: 'Student reactivated' },
  { value: 'student.deleted', label: 'Student deleted' },
  { value: 'student.photo_changed', label: 'Student photo added or changed' },
  { value: 'student.photo_removed', label: 'Student photo removed' },
  { value: 'subject.deleted', label: 'Subject deleted' },
  { value: 'points.awarded', label: 'Points awarded' },
  { value: 'points.rules_changed', label: 'Point rules changed' },
  { value: 'rewards.created', label: 'Reward added' },
  { value: 'rewards.updated', label: 'Reward edited' },
  { value: 'rewards.deactivated', label: 'Reward switched off' },
  { value: 'rewards.reactivated', label: 'Reward switched on' },
  { value: 'redemptions.requested', label: 'Reward redeemed' },
  { value: 'redemptions.approved', label: 'Reward approved' },
  { value: 'redemptions.rejected', label: 'Reward rejected' },
  { value: 'redemptions.fulfilled', label: 'Reward handed over' },
  { value: 'redemptions.cancelled', label: 'Reward request cancelled' },
  { value: 'smartboard.created', label: 'Smartboard added' },
  { value: 'smartboard.updated', label: 'Smartboard edited' },
  { value: 'smartboard.deactivated', label: 'Smartboard deactivated' },
  { value: 'smartboard.reactivated', label: 'Smartboard reactivated' },
  { value: 'smartboard.password_reset', label: 'Smartboard password reset' },
];

const formatDateTime = (iso: string) => new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });

/** Read-only record of important actions: published results, corrections, viewed logins. */
export default function ActivityPage() {
  const table = useTableState({ pageSize: 20, sort: { id: 'createdAt', order: 'desc' } });
  const actionFilter = useCheckboxFilter(ACTION_OPTIONS, table.resetPage);
  const params = {
    page: table.page,
    pageSize: table.pageSize,
    action: actionFilter.param?.join(','),
    sort: table.sort?.id,
    order: table.sort?.order,
  };
  const nothing = actionFilter.param?.length === 0;
  const query = useQuery({
    queryKey: auditKeys.list(params),
    queryFn: ({ signal }) => testsApi.audit(params, signal),
    enabled: !nothing,
  });

  const columns: DataColumn<AuditItem>[] = [
    {
      id: 'summary',
      header: 'What happened',
      sortable: true,
      filter: <CheckboxFilter {...actionFilter.bind('Action')} />,
      cell: (r) => <IconCell icon={<History size={18} />} title={r.summary} subtitle={r.reason ? `Reason: ${r.reason}` : undefined} />,
    },
    { id: 'actor', header: 'By', width: '12rem', hideBelow: 'sm', cell: (r) => r.actorName },
    { id: 'createdAt', header: 'When', width: '12rem', hideBelow: 'md', sortable: true, cell: (r) => formatDateTime(r.createdAt) },
  ];

  return (
    <Stack gap={5}>
      <PageHeader title="Activity log" breadcrumbs={[{ label: 'Dashboard', to: '/' }, { label: 'Activity log' }]} />
      <DataTable
        label="Activity log"
        columns={columns}
        rows={nothing ? [] : (query.data?.data ?? [])}
        loading={!nothing && query.isLoading}
        error={Boolean(query.error)}
        onRetry={() => void query.refetch()}
        total={nothing ? 0 : (query.data?.meta.total ?? 0)}
        page={table.page}
        pageSize={table.pageSize}
        onPageChange={table.setPage}
        onPageSizeChange={table.setPageSize}
        sort={table.sort}
        onSortChange={table.setSort}
        empty={
          <EmptyState
            title={actionFilter.isFiltered ? 'Nothing matches' : 'Nothing recorded yet'}
            description={actionFilter.isFiltered ? 'Try a different filter.' : 'Published results, corrections and viewed login details will appear here.'}
          />
        }
      />
    </Stack>
  );
}
