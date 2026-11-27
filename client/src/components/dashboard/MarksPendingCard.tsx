import { useQuery } from '@tanstack/react-query';
import { ClipboardList } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Badge, Button, DataTable, EmptyState, IconCell, Section, Stack, type DataColumn } from '@/components/common';
import { schoolApi } from '@/services/school/schoolApi';
import { dashboardKeys } from '@/services/school/schoolKeys';
import { testKeys, testsApi } from '@/services/tests/testsApi';
import type { TestListItem } from '@/types/domain';

interface TeacherRow {
  id: string;
  name: string;
  count: number;
}

/** The most waiting tests listed on the dashboard; "Open tests" has the rest. */
const OWN_TESTS_SHOWN = 10;

const formatDate = (iso: string) => new Date(iso).toLocaleDateString(undefined, { dateStyle: 'medium', timeZone: 'UTC' });

const TEACHER_COLUMNS: DataColumn<TeacherRow>[] = [
  { id: 'name', header: 'Teacher', cell: (r) => r.name },
  { id: 'count', header: 'Tests waiting', width: '10rem', align: 'right', cell: (r) => <Badge tone="warning">{r.count}</Badge> },
];

const TEST_COLUMNS: DataColumn<TestListItem>[] = [
  { id: 'name', header: 'Test', cell: (t) => <IconCell icon={<ClipboardList size={18} />} title={t.name} to={`/tests/${t.id}`} /> },
  { id: 'class', header: 'Class', width: '11rem', hideBelow: 'sm', cell: (t) => t.className },
  { id: 'subject', header: 'Subject', width: '12rem', hideBelow: 'sm', cell: (t) => t.subjectName },
  { id: 'date', header: 'Date', width: '10.5rem', hideBelow: 'md', cell: (t) => formatDate(t.date) },
];

/**
 * "Tests waiting for marks": drafts whose date has passed. A principal sees the whole school as one row per teacher
 * (who has the most waiting); a teacher sees their own tests themselves, each a link to enter the marks. Each part is
 * its own request, so a slow or failed one never blocks the page.
 */
export function MarksPendingCard() {
  const navigate = useNavigate();
  const summary = useQuery({
    queryKey: dashboardKeys.detail('marks-pending'),
    queryFn: ({ signal }) => schoolApi.marksPending(signal),
  });
  const data = summary.data;

  // No per-teacher breakdown means the caller is a teacher: list their own waiting tests instead of a count.
  const own = Boolean(data && data.teachers.length === 0 && data.total > 0);
  const filters = { page: 1, pageSize: OWN_TESTS_SHOWN, status: 'pending' };
  const tests = useQuery({
    queryKey: testKeys.list(filters),
    queryFn: ({ signal }) => testsApi.list(filters, signal),
    enabled: own,
  });

  const teacherRows: TeacherRow[] = (data?.teachers ?? []).map((t) => ({ id: t.teacherId, name: t.name || 'Unknown teacher', count: t.count }));
  const title = data && data.total > 0 ? `Tests waiting for marks · ${data.total}` : 'Tests waiting for marks';
  const empty = <EmptyState title="All caught up" description="No test is waiting for marks." />;
  const hasRows = own ? (tests.data?.data.length ?? 0) > 0 : teacherRows.length > 0;

  return (
    <Section title={title}>
      <Stack gap={3}>
        {own ? (
          <DataTable
            label="Tests waiting for marks"
            columns={TEST_COLUMNS}
            rows={tests.data?.data ?? []}
            loading={tests.isLoading}
            error={Boolean(tests.error && !tests.data)}
            onRetry={() => void tests.refetch()}
            onRowClick={(t) => navigate(`/tests/${t.id}`)}
            empty={empty}
          />
        ) : (
          <DataTable
            label="Tests waiting for marks"
            columns={TEACHER_COLUMNS}
            rows={teacherRows}
            loading={summary.isLoading}
            error={Boolean(summary.error && !data)}
            onRetry={() => void summary.refetch()}
            empty={empty}
          />
        )}
        {hasRows && (
          <div>
            <Button variant="secondary" size="sm" onClick={() => navigate('/tests')}>
              Open tests
            </Button>
          </div>
        )}
      </Stack>
    </Section>
  );
}
