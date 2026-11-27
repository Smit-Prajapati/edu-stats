import { ClipboardList, Pencil, Plus } from 'lucide-react';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import {
  Button,
  CheckboxFilter,
  ChipTabs,
  DataTable,
  EmptyState,
  IconButton,
  IconCell,
  PageHeader,
  PrerequisiteModal,
  Row,
  RowActions,
  Stack,
  type DataColumn,
  type FilterOption,
} from '@/components/common';
import { CreateTestModal } from '@/components/tests/CreateTestModal';
import { EditTestModal } from '@/components/tests/EditTestModal';
import { TestStatusBadge } from '@/components/tests/TestStatusBadge';
import { useCheckboxFilter } from '@/hooks/useCheckboxFilter';
import { useTableState } from '@/hooks/useTableState';
import { teachingKeys, testsApi } from '@/services/tests/testsApi';
import { useAuthStore } from '@/store/authStore';
import type { TestFilterStatus, TestListItem } from '@/types/domain';
import { useTestOptions, useTestsPageData } from './useTestsPageData';

const STATUS_OPTIONS: FilterOption[] = [
  { value: 'draft', label: 'Draft' },
  { value: 'pending', label: 'Marks pending' },
  { value: 'published', label: 'Published' },
];

const formatDate = (iso: string) => new Date(iso).toLocaleDateString(undefined, { dateStyle: 'medium' });

/** Distinct (value, label) pairs, in first-seen order. */
const distinct = (pairs: { value: string; label: string }[]): FilterOption[] => [...new Map(pairs.map((p) => [p.value, p])).values()];

interface TestsViewProps {
  /** Show only this class: no class filter or column, and new tests are for this class. Used by the class page. */
  classId?: string;
}

/** The tests list. With a `classId` it is that class only (the class page); without, everything the user can see. */
export function TestsView({ classId }: TestsViewProps) {
  const navigate = useNavigate();
  const table = useTableState({ sort: { id: 'date', order: 'desc' } });
  const [creating, setCreating] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [owner, setOwner] = useState<'all' | 'mine' | 'others'>('all');

  // A class teacher also sees other teachers' tests of their class: tabs split yours from theirs, and "All" tints yours.
  const isTeacher = useAuthStore((s) => s.user?.role) === 'teacher';
  const teaching = useQuery({ queryKey: teachingKeys.list(), queryFn: ({ signal }) => testsApi.teachingClasses(signal), enabled: isTeacher });
  const showOwnerTabs = isTeacher && Boolean(teaching.data?.some((c) => c.isClassTeacher));
  const ownerFilter = showOwnerTabs && owner !== 'all' ? owner : undefined;

  // The class / subject filters offer what the signed-in user can see: the pairs they can make tests for.
  const { options: allOptions, isLoadingOptions } = useTestOptions();
  const options = classId ? allOptions.filter((o) => o.classId === classId) : allOptions;
  const classOptions = distinct(options.map((o) => ({ value: o.classId, label: o.className })));
  const subjectOptions = distinct(options.map((o) => ({ value: o.subjectId, label: o.subjectName })));
  const statusFilter = useCheckboxFilter(STATUS_OPTIONS, table.resetPage);
  const classFilter = useCheckboxFilter(classOptions, table.resetPage);
  const subjectFilter = useCheckboxFilter(subjectOptions, table.resetPage);

  const data = useTestsPageData(table, {
    statuses: statusFilter.param as TestFilterStatus[] | undefined,
    classIds: classId ? [classId] : classFilter.param,
    subjectIds: subjectFilter.param,
    owner: ownerFilter,
  });
  const filtered = statusFilter.isFiltered || (!classId && classFilter.isFiltered) || subjectFilter.isFiltered;

  // A test belongs to a subject taught in a class, so that assignment must exist first.
  const onCreate = () => {
    if (isLoadingOptions) return;
    return options.length === 0 ? setNeedsSetup(true) : setCreating(true);
  };

  const addButton = (
    <Button size="sm" startIcon={<Plus size={18} />} onClick={onCreate}>
      Create test
    </Button>
  );

  const allColumns: DataColumn<TestListItem>[] = [
    {
      id: 'name',
      header: 'Test',
      sortable: true,
      cell: (t) => <IconCell icon={<ClipboardList size={18} />} title={t.name} to={`/tests/${t.id}`} />,
    },
    { id: 'class', header: 'Class', width: '11rem', hideBelow: 'sm', filter: <CheckboxFilter {...classFilter.bind('Class')} />, cell: (t) => t.className },
    { id: 'subject', header: 'Subject', width: '12rem', hideBelow: 'sm', filter: <CheckboxFilter {...subjectFilter.bind('Subject')} />, cell: (t) => t.subjectName },
    { id: 'teacher', header: 'Teacher', width: '12rem', hideBelow: 'md', cell: (t) => t.teacherName || '–' },
    { id: 'date', header: 'Date', width: '10.5rem', hideBelow: 'md', sortable: true, cell: (t) => formatDate(t.date) },
    { id: 'maxMarks', header: 'Out of', width: '7rem', hideBelow: 'md', sortable: true, cell: (t) => t.maxMarks },
    {
      id: 'status',
      header: 'Status',
      width: '10rem',
      sortable: true,
      filter: <CheckboxFilter {...statusFilter.bind('Status')} />,
      cell: (t) => <TestStatusBadge test={t} />,
    },
    {
      id: 'actions',
      header: 'Actions',
      width: '7rem',
      align: 'right',
      // Only drafts can be edited, and only by the test's own teacher or a principal; a published test is corrected through its marks.
      cell: (t) =>
        t.status === 'draft' && t.canManage ? (
          <RowActions>
            <IconButton aria-label={`Edit ${t.name}`} title="Edit test" onClick={() => setEditingId(t.id)}>
              <Pencil size={18} />
            </IconButton>
          </RowActions>
        ) : null,
    },
  ];
  const columns = classId ? allColumns.filter((c) => c.id !== 'class') : allColumns;

  return (
    <Stack gap={5}>
      {classId ? (
        <Row justify="end">{addButton}</Row>
      ) : (
        <PageHeader title="Tests" breadcrumbs={[{ label: 'Dashboard', to: '/' }, { label: 'Tests' }]} action={addButton} />
      )}

      {showOwnerTabs && (
        <ChipTabs
          aria-label="Whose tests"
          activeId={owner}
          onChange={(id) => {
            setOwner(id as 'all' | 'mine' | 'others');
            table.resetPage();
          }}
          tabs={[
            { id: 'all', label: 'All' },
            { id: 'mine', label: 'My tests' },
            { id: 'others', label: 'Other subjects' },
          ]}
        />
      )}

      <DataTable
        label="Tests"
        columns={columns}
        rows={data.tests}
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
        onRowClick={(t) => navigate(`/tests/${t.id}`)}
        rowHighlight={(t) => showOwnerTabs && owner === 'all' && t.canManage}
        empty={
          <EmptyState
            title={filtered ? 'No tests match' : 'No tests yet'}
            description={filtered ? 'Try a different filter.' : 'Create your first test, then enter the marks.'}
            action={filtered ? undefined : addButton}
          />
        }
      />

      <CreateTestModal open={creating} options={options} onClose={() => setCreating(false)} />
      <EditTestModal open={editingId !== null} testId={editingId ?? ''} onClose={() => setEditingId(null)} />
      <PrerequisiteModal
        open={needsSetup}
        title="Before creating a test"
        onClose={() => setNeedsSetup(false)}
        steps={[
          { label: 'Assign a subject (and its teacher) to a class', done: false, to: '/classes' },
          { label: 'Create the test', done: false, to: '/tests' },
        ]}
      />
    </Stack>
  );
}

export default function TestsPage() {
  return <TestsView />;
}
