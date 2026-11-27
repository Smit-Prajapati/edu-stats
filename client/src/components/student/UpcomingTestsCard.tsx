import { CalendarClock } from 'lucide-react';
import { Badge, Button, DataTable, EmptyState, IconCell, Section, Stack, type DataColumn } from '@/components/common';
import { useStudentUpcomingPreview } from '@/pages/student/useStudentData';
import type { UpcomingTest } from '@/types/domain';
import { testTypeText, whenText } from '@/utils/upcoming';

interface Props {
  /** How many of the next tests to show. */
  limit?: number;
  onSeeAll: () => void;
}

const COLUMNS: DataColumn<UpcomingTest>[] = [
  { id: 'name', header: 'Test', cell: (t) => <IconCell icon={<CalendarClock size={18} />} title={t.name} subtitle={testTypeText(t)} /> },
  { id: 'subject', header: 'Subject', hideBelow: 'sm', cell: (t) => t.subjectName },
  { id: 'max', header: 'Out of', width: '6rem', hideBelow: 'md', cell: (t) => t.maxMarks },
  {
    id: 'when',
    header: 'When',
    width: '9rem',
    cell: (t) => <Badge tone={whenText(t.date) === 'Today' ? 'accent' : 'neutral'}>{whenText(t.date)}</Badge>,
  },
];

/** The home page's next few tests: what, when and out of how much. Never any marks. */
export function UpcomingTestsCard({ limit = 4, onSeeAll }: Props) {
  const { data, isLoading, error, refetch } = useStudentUpcomingPreview(limit);
  const tests = data?.data ?? [];

  return (
    <Section title="Upcoming tests">
      <Stack gap={3}>
        <DataTable
          label="Upcoming tests"
          columns={COLUMNS}
          rows={tests}
          loading={isLoading}
          error={Boolean(error && !data)}
          onRetry={() => void refetch()}
          empty={<EmptyState title="No upcoming tests" description="Tests your teachers share with the class show up here." />}
        />
        {tests.length > 0 && (
          <div>
            <Button variant="secondary" size="sm" onClick={onSeeAll}>
              See all upcoming tests
            </Button>
          </div>
        )}
      </Stack>
    </Section>
  );
}
