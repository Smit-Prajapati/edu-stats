import { BookOpen, Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import {
  Badge,
  Button,
  ConfirmModal,
  DataTable,
  EmptyState,
  IconCell,
  PageHeader,
  RowActions,
  RowMenu,
  Stack,
  type DataColumn,
} from '@/components/common';
import { SubjectModal } from '@/components/subjects/SubjectModal';
import { useClientTable } from '@/hooks/useClientTable';
import { useTableState } from '@/hooks/useTableState';
import { normalizeError } from '@/services/api/apiError';
import { notificationService } from '@/services/notifications/notificationService';
import type { SubjectItem } from '@/types/domain';
import { useDeleteSubject, useSubjectsPageData } from './useSubjectsPageData';

const SORT_VALUES = { name: (s: SubjectItem) => s.name, code: (s: SubjectItem) => s.code };

export default function SubjectsPage() {
  const { subjects, isLoading, error, refetch } = useSubjectsPageData();
  const table = useTableState({ sort: { id: 'name', order: 'asc' } });
  const view = useClientTable(subjects, table, { sortValue: SORT_VALUES });
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<SubjectItem | null>(null);
  const [deleting, setDeleting] = useState<SubjectItem | null>(null);
  const remove = useDeleteSubject();

  const addButton = (
    <Button size="sm" startIcon={<Plus size={18} />} onClick={() => setAdding(true)}>
      Add subject
    </Button>
  );

  const columns: DataColumn<SubjectItem>[] = [
    { id: 'name', header: 'Subject', sortable: true, cell: (s) => <IconCell icon={<BookOpen size={18} />} title={s.name} /> },
    { id: 'code', header: 'Code', sortable: true, width: '10rem', cell: (s) => (s.code ? <Badge>{s.code}</Badge> : '–') },
    {
      id: 'actions',
      header: '',
      width: '5rem',
      align: 'right',
      cell: (s) => (
        <RowActions>
          <RowMenu
            label={`Actions for ${s.name}`}
            items={[
              { label: 'Edit', icon: <Pencil size={16} />, onSelect: () => setEditing(s) },
              { label: 'Delete…', icon: <Trash2 size={16} />, danger: true, onSelect: () => setDeleting(s) },
            ]}
          />
        </RowActions>
      ),
    },
  ];

  const closeDelete = () => {
    setDeleting(null);
    remove.reset();
  };

  return (
    <Stack gap={5}>
      <PageHeader title="Subjects" breadcrumbs={[{ label: 'Dashboard', to: '/' }, { label: 'Subjects' }]} action={addButton} />

      <DataTable
        label="Subjects"
        columns={columns}
        rows={view.rows}
        loading={isLoading}
        error={Boolean(error)}
        onRetry={() => void refetch()}
        total={view.total}
        page={table.page}
        pageSize={table.pageSize}
        onPageChange={table.setPage}
        onPageSizeChange={table.setPageSize}
        sort={table.sort}
        onSortChange={table.setSort}
        empty={<EmptyState title="No subjects yet" description="Add the subjects your school teaches." action={addButton} />}
      />

      <SubjectModal open={adding} onClose={() => setAdding(false)} />
      <SubjectModal open={editing !== null} subject={editing} onClose={() => setEditing(null)} />
      <ConfirmModal
        open={deleting !== null}
        title={`Delete ${deleting?.name ?? 'subject'}`}
        message="This permanently removes the subject. It can only be deleted while no class teaches it and no test was made for it."
        confirmLabel="Delete subject"
        danger
        loading={remove.isPending}
        error={remove.error ? normalizeError(remove.error).message : undefined}
        onClose={closeDelete}
        onConfirm={() =>
          deleting &&
          remove.mutate(deleting.id, {
            onSuccess: () => {
              notificationService.show('success', `${deleting.name} has been deleted.`);
              closeDelete();
            },
          })
        }
      />
    </Stack>
  );
}
