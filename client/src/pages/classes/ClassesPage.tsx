import { BookOpen, Pencil, Plus, School } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ClassModal } from '@/components/classes/ClassModal';
import { ClassSubjectsModal } from '@/components/classes/ClassSubjectsModal';
import {
  Button,
  CheckboxFilter,
  DataTable,
  EmptyState,
  IconCell,
  PageHeader,
  PrerequisiteModal,
  RowActions,
  RowMenu,
  Stack,
  type DataColumn,
  type FilterOption,
} from '@/components/common';
import { useCheckboxFilter } from '@/hooks/useCheckboxFilter';
import { useClientTable } from '@/hooks/useClientTable';
import { useTableState } from '@/hooks/useTableState';
import { useTeacherOptions } from '@/hooks/useTeacherOptions';
import type { ClassItem } from '@/types/domain';
import { useClassesPageData } from './useClassesPageData';

const SORT_VALUES = {
  name: (c: ClassItem) => c.name,
  teacher: (c: ClassItem) => c.classTeacher.name,
  students: (c: ClassItem) => c.studentCount,
};

export default function ClassesPage() {
  const navigate = useNavigate();
  const { classes, isLoading, error, refetch } = useClassesPageData();
  const { teachers, isLoading: loadingTeachers } = useTeacherOptions();
  const table = useTableState({ sort: { id: 'name', order: 'asc' } });
  // Filter by class teacher: the options are the teachers who lead a class.
  const teacherOptions: FilterOption[] = [...new Map(classes.map((c) => [c.classTeacher.id, { value: c.classTeacher.id, label: c.classTeacher.name }])).values()];
  const teacherFilter = useCheckboxFilter(teacherOptions, table.resetPage);
  const view = useClientTable(classes, table, { filter: (c) => teacherFilter.matches(c.classTeacher.id), sortValue: SORT_VALUES });
  const [adding, setAdding] = useState(false);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [editing, setEditing] = useState<ClassItem | null>(null);
  const [subjectsFor, setSubjectsFor] = useState<{ id: string; name: string } | null>(null);

  // A class needs a class teacher, so teachers come first.
  const onAdd = () => (!loadingTeachers && teachers.length === 0 ? setNeedsSetup(true) : setAdding(true));

  const addButton = (
    <Button size="sm" startIcon={<Plus size={18} />} onClick={onAdd}>
      Add class
    </Button>
  );

  const columns: DataColumn<ClassItem>[] = [
    { id: 'name', header: 'Class', sortable: true, cell: (c) => <IconCell icon={<School size={18} />} title={c.name} to={`/classes/${c.id}`} /> },
    {
      id: 'teacher',
      header: 'Class teacher',
      sortable: true,
      hideBelow: 'sm',
      filter: <CheckboxFilter {...teacherFilter.bind('Class teacher')} />,
      cell: (c) => c.classTeacher.name,
    },
    {
      id: 'students',
      header: 'Students',
      sortable: true,
      width: '8rem',
      hideBelow: 'md',
      cell: (c) => c.studentCount,
    },
    {
      id: 'subjects',
      header: '',
      width: '12rem',
      align: 'right',
      cell: (c) => (
        <RowActions>
          <Button size="sm" variant="secondary" startIcon={<BookOpen size={15} />} onClick={() => setSubjectsFor({ id: c.id, name: c.name })}>
            Subjects
          </Button>
          <RowMenu label={`Actions for ${c.name}`} items={[{ label: 'Edit', icon: <Pencil size={16} />, onSelect: () => setEditing(c) }]} />
        </RowActions>
      ),
    },
  ];

  return (
    <Stack gap={5}>
      <PageHeader title="Classes" breadcrumbs={[{ label: 'Dashboard', to: '/' }, { label: 'Classes' }]} action={addButton} />

      <DataTable
        label="Classes"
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
        onRowClick={(c) => navigate(`/classes/${c.id}`)}
        empty={
          <EmptyState
            title={teacherFilter.isFiltered ? 'No classes match' : 'No classes yet'}
            description={
              teacherFilter.isFiltered
                ? 'Try a different filter.'
                : 'Create your first class. Each class has a class teacher, and you can then assign its subjects.'
            }
            action={teacherFilter.isFiltered ? undefined : addButton}
          />
        }
      />

      <ClassModal open={adding} onClose={() => setAdding(false)} />
      <ClassModal open={editing !== null} cls={editing} onClose={() => setEditing(null)} />
      <ClassSubjectsModal target={subjectsFor} onClose={() => setSubjectsFor(null)} />
      <PrerequisiteModal
        open={needsSetup}
        title="Before adding a class"
        onClose={() => setNeedsSetup(false)}
        steps={[
          { label: 'Add a teacher (to be the class teacher)', done: teachers.length > 0, to: '/teachers' },
          { label: 'Create the class', done: false, to: '/classes' },
        ]}
      />
    </Stack>
  );
}
