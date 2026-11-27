import { Building2 } from 'lucide-react';
import {
  Button,
  CheckboxFilter,
  DataTable,
  EmptyState,
  IconCell,
  PageHeader,
  RowActions,
  Stack,
  StatusBadge,
  type DataColumn,
  type FilterOption,
} from '@/components/common';
import { useCheckboxFilter } from '@/hooks/useCheckboxFilter';
import { useTableState } from '@/hooks/useTableState';
import type { PlatformSchool, SchoolStatus } from '@/services/platform/platformApi';
import { usePlatformSchoolsData, useSetSchoolStatus } from './usePlatformSchoolsData';

const STATUS_OPTIONS: FilterOption[] = [
  { value: 'pending', label: 'Pending approval' },
  { value: 'active', label: 'Active' },
  { value: 'suspended', label: 'Suspended' },
];

const formatDate = (iso: string) => new Date(iso).toLocaleDateString(undefined, { dateStyle: 'medium' });

/** Super admin: review new school registrations and activate or suspend schools. */
export default function SchoolsPage() {
  const table = useTableState({ sort: { id: 'createdAt', order: 'desc' } });
  const statusFilter = useCheckboxFilter(STATUS_OPTIONS, table.resetPage);
  const { schools, total, isLoading, error, refetch } = usePlatformSchoolsData(table, statusFilter.param as SchoolStatus[] | undefined);
  const setSchoolStatus = useSetSchoolStatus();
  const busyId = setSchoolStatus.isPending ? setSchoolStatus.variables.id : null;

  const act = (id: string, next: 'active' | 'suspended') => setSchoolStatus.mutate({ id, status: next });

  const columns: DataColumn<PlatformSchool>[] = [
    {
      id: 'name',
      header: 'School',
      sortable: true,
      cell: (s) => <IconCell icon={<Building2 size={18} />} title={s.name} subtitle={s.principal ? s.principal.email : undefined} />,
    },
    { id: 'principal', header: 'Principal', hideBelow: 'md', cell: (s) => s.principal?.name ?? '–' },
    { id: 'createdAt', header: 'Registered', width: '10.5rem', hideBelow: 'md', sortable: true, cell: (s) => formatDate(s.createdAt) },
    {
      id: 'status',
      header: 'Status',
      width: '10rem',
      sortable: true,
      filter: <CheckboxFilter {...statusFilter.bind('Status')} />,
      cell: (s) => <StatusBadge status={s.status} />,
    },
    {
      id: 'actions',
      header: '',
      width: '14rem',
      align: 'right',
      cell: (s) => (
        <RowActions>
          {s.status !== 'active' && (
            <Button size="sm" loading={busyId === s.id} onClick={() => act(s.id, 'active')}>
              {s.status === 'pending' ? 'Approve' : 'Reactivate'}
            </Button>
          )}
          {s.status !== 'suspended' && (
            <Button size="sm" variant="secondary" loading={busyId === s.id} onClick={() => act(s.id, 'suspended')}>
              {s.status === 'pending' ? 'Reject' : 'Suspend'}
            </Button>
          )}
        </RowActions>
      ),
    },
  ];

  const filtered = table.search.trim() !== '' || statusFilter.isFiltered;

  return (
    <Stack gap={5}>
      <PageHeader title="Schools" breadcrumbs={[{ label: 'Dashboard', to: '/' }, { label: 'Schools' }]} />
      <DataTable
        label="Schools"
        columns={columns}
        rows={schools}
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
        search={{ label: 'Search schools', placeholder: 'Search by school name', value: table.search, onChange: table.setSearch }}
        empty={<EmptyState title={filtered ? 'No schools match' : 'No schools have registered yet.'} description={filtered ? 'Try a different search or filter.' : undefined} />}
      />
    </Stack>
  );
}
