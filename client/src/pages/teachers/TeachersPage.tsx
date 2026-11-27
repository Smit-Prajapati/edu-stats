import { KeyRound, Pencil, Plus, Power, RotateCcw, Trash2 } from 'lucide-react';
import { useState } from 'react';
import {
  Button,
  CheckboxFilter,
  DataTable,
  EmptyState,
  IconButton,
  PageHeader,
  PersonCell,
  RowActions,
  RowMenu,
  Stack,
  StatusBadge,
  type DataColumn,
  type FilterOption,
} from '@/components/common';
import { DeleteAccountModal } from '@/components/people/DeleteAccountModal';
import { PersonCredentialsModal } from '@/components/people/PersonCredentialsModal';
import { AddTeacherModal } from '@/components/teachers/AddTeacherModal';
import { EditTeacherModal } from '@/components/teachers/EditTeacherModal';
import { DeactivateTeacherModal } from '@/components/teachers/DeactivateTeacherModal';
import { useCheckboxFilter } from '@/hooks/useCheckboxFilter';
import { useReactivatePerson } from '@/hooks/usePersonLifecycle';
import { useTableState } from '@/hooks/useTableState';
import { notificationService } from '@/services/notifications/notificationService';
import type { PersonStatus } from '@/services/school/schoolApi';
import type { TeacherItem } from '@/types/domain';
import { GENDER_FILTER_OPTIONS, genderLabel } from '@/utils/gender';
import { useTeachersPageData } from './useTeachersPageData';

const STATUS_OPTIONS: FilterOption[] = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
];

export default function TeachersPage() {
  const table = useTableState({ sort: { id: 'name', order: 'asc' } });
  const statusFilter = useCheckboxFilter(STATUS_OPTIONS, table.resetPage);
  const genderFilter = useCheckboxFilter(GENDER_FILTER_OPTIONS, table.resetPage);
  const [adding, setAdding] = useState(false);
  const [viewing, setViewing] = useState<{ id: string; name: string } | null>(null);
  const [editingTeacher, setEditingTeacher] = useState<TeacherItem | null>(null);
  const [deactivating, setDeactivating] = useState<{ id: string; name: string } | null>(null);
  const [deleting, setDeleting] = useState<{ id: string; name: string; username: string } | null>(null);
  const { teachers, total, isLoading, error, refetch } = useTeachersPageData(
    table,
    statusFilter.param as PersonStatus[] | undefined,
    genderFilter.param,
  );
  const reactivate = useReactivatePerson('teachers');

  const addButton = (
    <Button size="sm" startIcon={<Plus size={18} />} onClick={() => setAdding(true)}>
      Add teacher
    </Button>
  );

  const columns: DataColumn<TeacherItem>[] = [
    { id: 'name', header: 'Name', sortable: true, cell: (t) => <PersonCell name={t.name} /> },
    { id: 'username', header: 'Username', sortable: true, hideBelow: 'sm', cell: (t) => t.username },
    {
      id: 'gender',
      header: 'Gender',
      width: '8rem',
      sortable: true,
      hideBelow: 'sm',
      filter: <CheckboxFilter {...genderFilter.bind('Gender')} />,
      cell: (t) => genderLabel(t.gender),
    },
    {
      id: 'status',
      header: 'Status',
      width: '9rem',
      filter: (
        <CheckboxFilter {...statusFilter.bind('Status')} />
      ),
      cell: (t) => <StatusBadge status={t.status} />,
    },
    {
      id: 'actions',
      header: '',
      width: '7rem',
      align: 'right',
      cell: (t) => {
        const inactive = t.status !== 'active';
        return (
          <RowActions>
            {!inactive && (
              <IconButton
                aria-label={`View login details for ${t.name}`}
                title="View login details"
                onClick={() => setViewing({ id: t.id, name: t.name })}
              >
                <KeyRound size={16} />
              </IconButton>
            )}
            <RowMenu
              label={`Actions for ${t.name}`}
              items={[
                ...(inactive ? [] : [{ label: 'Edit', icon: <Pencil size={16} />, onSelect: () => setEditingTeacher(t) }]),
                inactive
                  ? {
                      label: 'Reactivate',
                      icon: <RotateCcw size={16} />,
                      onSelect: () =>
                        reactivate.mutate(
                          { id: t.id },
                          { onSuccess: () => notificationService.show('success', `${t.name} is active again.`) },
                        ),
                    }
                  : { label: 'Deactivate', icon: <Power size={16} />, onSelect: () => setDeactivating({ id: t.id, name: t.name }) },
                {
                  label: 'Delete…',
                  icon: <Trash2 size={16} />,
                  danger: true,
                  onSelect: () => setDeleting({ id: t.id, name: t.name, username: t.username }),
                },
              ]}
            />
          </RowActions>
        );
      },
    },
  ];

  const filtered = table.search.trim() !== '' || statusFilter.isFiltered || genderFilter.isFiltered;

  return (
    <Stack gap={5}>
      <PageHeader title="Teachers" breadcrumbs={[{ label: 'Dashboard', to: '/' }, { label: 'Teachers' }]} action={addButton} />

      <DataTable
        label="Teachers"
        columns={columns}
        rows={teachers}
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
        search={{ label: 'Search teachers', placeholder: 'Search by name or username', value: table.search, onChange: table.setSearch }}
        empty={
          <EmptyState
            title={filtered ? 'No teachers match' : 'No teachers yet'}
            description={filtered ? 'Try a different search or filter.' : 'Add teachers first: every class needs a class teacher.'}
            action={filtered ? undefined : addButton}
          />
        }
      />

      <AddTeacherModal open={adding} onClose={() => setAdding(false)} />
      <EditTeacherModal teacher={editingTeacher} onClose={() => setEditingTeacher(null)} />
      <DeactivateTeacherModal target={deactivating} onClose={() => setDeactivating(null)} />
      <DeleteAccountModal
        kind="teachers"
        person={deleting}
        onClose={() => setDeleting(null)}
        onDeactivateInstead={() => deleting && setDeactivating({ id: deleting.id, name: deleting.name })}
      />
      <PersonCredentialsModal kind="teachers" person={viewing} onClose={() => setViewing(null)} />
    </Stack>
  );
}
