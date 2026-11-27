import { Camera, ImageOff, KeyRound, Pencil, Plus, Power, RotateCcw, Trash2 } from 'lucide-react';
import { useState } from 'react';
import {
  Badge,
  Button,
  CheckboxFilter,
  ConfirmModal,
  DataTable,
  EmptyState,
  IconButton,
  PageHeader,
  PersonCell,
  PrerequisiteModal,
  Row,
  RowActions,
  RowMenu,
  Stack,
  StatusBadge,
  type DataColumn,
  type FilterOption,
} from '@/components/common';
import { DeleteAccountModal } from '@/components/people/DeleteAccountModal';
import { PersonCredentialsModal } from '@/components/people/PersonCredentialsModal';
import { AddStudentModal } from '@/components/students/AddStudentModal';
import { EditStudentModal } from '@/components/students/EditStudentModal';
import { PhotoModal } from '@/components/students/PhotoModal';
import { DeactivateStudentModal } from '@/components/students/DeactivateStudentModal';
import { ReactivateStudentModal } from '@/components/students/ReactivateStudentModal';
import { useCheckboxFilter } from '@/hooks/useCheckboxFilter';
import { useTableState } from '@/hooks/useTableState';
import { useTeacherOptions } from '@/hooks/useTeacherOptions';
import { useClassesPageData } from '@/pages/classes/useClassesPageData';
import { normalizeError } from '@/services/api/apiError';
import type { PersonStatus } from '@/services/school/schoolApi';
import type { StudentItem } from '@/types/domain';
import { GENDER_FILTER_OPTIONS, genderLabel } from '@/utils/gender';
import { useStudentsPageData } from './useStudentsPageData';
import { useRemoveStudentPhoto } from './useStudentPhoto';

const STATUS_OPTIONS: FilterOption[] = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
];

interface StudentsViewProps {
  /** Show only this class: no class filter or column. Used by the class page. */
  classId?: string;
}

/** The students list. With a `classId` it is that class only (the class page); without, the whole school. */
export function StudentsView({ classId }: StudentsViewProps) {
  const table = useTableState({ sort: { id: 'name', order: 'asc' } });
  const [adding, setAdding] = useState(false);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [viewing, setViewing] = useState<{ id: string; name: string } | null>(null);
  const [editingStudent, setEditingStudent] = useState<StudentItem | null>(null);
  const [photoTarget, setPhotoTarget] = useState<StudentItem | null>(null);
  const [removingPhoto, setRemovingPhoto] = useState<StudentItem | null>(null);
  const [deactivating, setDeactivating] = useState<{ id: string; name: string } | null>(null);
  const [reactivating, setReactivating] = useState<{ id: string; name: string } | null>(null);
  const [deleting, setDeleting] = useState<{ id: string; name: string; username: string } | null>(null);

  // The class filter's options are the school's classes, so they are loaded before the students query.
  const { classes } = useClassesPageData();
  const classOptions: FilterOption[] = classes.map((c) => ({ value: c.id, label: c.name }));
  const statusFilter = useCheckboxFilter(STATUS_OPTIONS, table.resetPage);
  const classFilter = useCheckboxFilter(classOptions, table.resetPage);
  const genderFilter = useCheckboxFilter(GENDER_FILTER_OPTIONS, table.resetPage);

  const data = useStudentsPageData(table, {
    statuses: statusFilter.param as PersonStatus[] | undefined,
    classIds: classId ? [classId] : classFilter.param,
    genders: genderFilter.param,
  });
  const { teachers, isLoading: loadingTeachers } = useTeacherOptions();

  // The dialogs show the newest copy of a row, so a photo that was just saved appears in them straight away.
  const latest = (s: StudentItem) => data.students.find((row) => row.id === s.id);
  const editing = editingStudent && (latest(editingStudent) ?? editingStudent);
  const removePhoto = useRemoveStudentPhoto();
  const closeRemovePhoto = () => {
    setRemovingPhoto(null);
    removePhoto.reset();
  };

  const hasClasses = classes.length > 0;
  const hasTeachers = teachers.length > 0;
  const filtered = table.search.trim() !== '' || statusFilter.isFiltered || (!classId && classFilter.isFiltered) || genderFilter.isFiltered;

  // Students need a class, and a class needs a class teacher: guide the user through the order.
  const onAdd = () => {
    if (data.isLoadingClasses || loadingTeachers) return;
    return hasClasses ? setAdding(true) : setNeedsSetup(true);
  };

  const addButton = (
    <Button size="sm" startIcon={<Plus size={18} />} onClick={onAdd}>
      Add student
    </Button>
  );

  const allColumns: DataColumn<StudentItem>[] = [
    { id: 'name', header: 'Name', sortable: true, cell: (s) => <PersonCell name={s.name} photoUrl={s.photoUrl} /> },
    { id: 'username', header: 'Username', sortable: true, hideBelow: 'md', cell: (s) => s.username },
    {
      id: 'gender',
      header: 'Gender',
      width: '8rem',
      sortable: true,
      hideBelow: 'md',
      filter: <CheckboxFilter {...genderFilter.bind('Gender')} />,
      cell: (s) => genderLabel(s.gender),
    },
    { id: 'roll', header: 'Roll', width: '6rem', hideBelow: 'md', cell: (s) => s.rollNumber || '–' },
    {
      id: 'class',
      header: 'Class',
      width: '11rem',
      hideBelow: 'sm',
      filter: (
        <CheckboxFilter {...classFilter.bind('Class')} />
      ),
      cell: (s) => (s.className ? <Badge tone={s.status === 'active' ? 'accent' : 'neutral'}>{s.className}</Badge> : '–'),
    },
    {
      id: 'status',
      header: 'Status',
      width: '9rem',
      filter: (
        <CheckboxFilter {...statusFilter.bind('Status')} />
      ),
      cell: (s) => <StatusBadge status={s.status} />,
    },
    {
      id: 'actions',
      header: '',
      width: '7rem',
      align: 'right',
      cell: (s) => {
        const inactive = s.status !== 'active';
        return (
          <RowActions>
            {!inactive && (
              <IconButton
                aria-label={`View login details for ${s.name}`}
                title="View login details"
                onClick={() => setViewing({ id: s.id, name: s.name })}
              >
                <KeyRound size={16} />
              </IconButton>
            )}
            <RowMenu
              label={`Actions for ${s.name}`}
              items={[
                ...(inactive
                  ? []
                  : [
                      { label: 'Edit', icon: <Pencil size={16} />, onSelect: () => setEditingStudent(s) },
                      { label: s.photoUrl ? 'Change photo' : 'Add photo', icon: <Camera size={16} />, onSelect: () => setPhotoTarget(s) },
                      ...(s.photoUrl ? [{ label: 'Remove photo…', icon: <ImageOff size={16} />, onSelect: () => setRemovingPhoto(s) }] : []),
                    ]),
                inactive
                  ? { label: 'Reactivate', icon: <RotateCcw size={16} />, onSelect: () => setReactivating({ id: s.id, name: s.name }) }
                  : { label: 'Deactivate', icon: <Power size={16} />, onSelect: () => setDeactivating({ id: s.id, name: s.name }) },
                {
                  label: 'Delete…',
                  icon: <Trash2 size={16} />,
                  danger: true,
                  onSelect: () => setDeleting({ id: s.id, name: s.name, username: s.username }),
                },
              ]}
            />
          </RowActions>
        );
      },
    },
  ];
  const columns = classId ? allColumns.filter((c) => c.id !== 'class') : allColumns;

  return (
    <Stack gap={5}>
      {classId ? (
        <Row justify="end">{addButton}</Row>
      ) : (
        <PageHeader title="Students" breadcrumbs={[{ label: 'Dashboard', to: '/' }, { label: 'Students' }]} action={addButton} />
      )}

      <DataTable
        label="Students"
        columns={columns}
        rows={data.students}
        loading={data.isLoading}
        error={Boolean(data.error)}
        onRetry={() => void data.refetch()}
        total={data.total}
        page={table.page}
        pageSize={table.pageSize}
        onPageChange={table.setPage}
        onPageSizeChange={table.setPageSize}
        sort={table.sort}
        onSortChange={table.setSort}
        search={{ label: 'Search students', placeholder: 'Search by name or username', value: table.search, onChange: table.setSearch }}
        empty={
          <EmptyState
            title={filtered ? 'No students match' : 'No students yet'}
            description={filtered ? 'Try a different search or filter.' : 'Add your first student to a class.'}
            action={filtered ? undefined : addButton}
          />
        }
      />

      <AddStudentModal open={adding} classes={data.classes} defaultClassId={classId} onClose={() => setAdding(false)} />
      <EditStudentModal student={editing} classes={data.classes} onChangePhoto={setPhotoTarget} onClose={() => setEditingStudent(null)} />
      <PhotoModal student={photoTarget && (latest(photoTarget) ?? photoTarget)} onClose={() => setPhotoTarget(null)} />
      <ConfirmModal
        open={removingPhoto !== null}
        title="Remove photo?"
        message={`${removingPhoto?.name ?? 'The student'} will show with their initials again, and the picture is deleted from storage.`}
        confirmLabel="Remove photo"
        danger
        loading={removePhoto.isPending}
        error={removePhoto.error ? normalizeError(removePhoto.error).message : undefined}
        onConfirm={() => removingPhoto && removePhoto.mutate(removingPhoto.id, { onSuccess: closeRemovePhoto })}
        onClose={closeRemovePhoto}
      />
      <DeactivateStudentModal target={deactivating} onClose={() => setDeactivating(null)} />
      <ReactivateStudentModal target={reactivating} classes={data.classes} onClose={() => setReactivating(null)} />
      <DeleteAccountModal
        kind="students"
        person={deleting}
        onClose={() => setDeleting(null)}
        onDeactivateInstead={() => deleting && setDeactivating({ id: deleting.id, name: deleting.name })}
      />
      <PersonCredentialsModal kind="students" person={viewing} onClose={() => setViewing(null)} />
      <PrerequisiteModal
        open={needsSetup}
        title="Before adding a student"
        onClose={() => setNeedsSetup(false)}
        steps={[
          { label: 'Add a teacher', done: hasTeachers, to: '/teachers' },
          { label: 'Create a class (with a class teacher)', done: hasClasses, to: '/classes' },
          { label: 'Add the student', done: false, to: '/students' },
        ]}
      />
    </Stack>
  );
}

export default function StudentsPage() {
  return <StudentsView />;
}
