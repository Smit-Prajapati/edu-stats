import { Hourglass } from 'lucide-react';
import { DataTable, EmptyState, IconCell, Section, Stack, Text, type DataColumn } from '@/components/common';
import { useStudentAwaitingResults } from '@/pages/student/useStudentData';
import type { AwaitingTest } from '@/types/domain';
import { dayText, testTypeText } from '@/utils/upcoming';

const COLUMNS: DataColumn<AwaitingTest>[] = [
  { id: 'name', header: 'Test', cell: (t) => <IconCell icon={<Hourglass size={18} />} title={t.name} subtitle={testTypeText(t)} /> },
  { id: 'subject', header: 'Subject', hideBelow: 'sm', cell: (t) => t.subjectName },
  { id: 'date', header: 'Date', width: '10rem', cell: (t) => dayText(t.date) },
];

/**
 * Tests the class has already taken whose results are not published yet (last 30 days). Calm, neutral wording: it
 * only says the results are coming. Hidden when there is nothing to show; a failed load shows a small retry and
 * never touches the results table below it. Never any marks.
 */
export function AwaitingResultsCard() {
  const { data, isLoading, error, refetch } = useStudentAwaitingResults();
  const tests = data ?? [];

  if (!isLoading && !error && tests.length === 0) return null;

  return (
    <Section title="Awaiting results">
      <Stack gap={3}>
        <Text variant="small" tone="muted">
          Your teacher will publish these results here.
        </Text>
        <DataTable
          label="Awaiting results"
          columns={COLUMNS}
          rows={tests}
          loading={isLoading}
          error={Boolean(error && !data)}
          onRetry={() => void refetch()}
          empty={<EmptyState title="Nothing waiting" />}
        />
      </Stack>
    </Section>
  );
}
