import { PageHeader, Stack } from '@/components/common';
import { AwaitingResultsCard } from '@/components/student/AwaitingResultsCard';
import { ResultsTable } from '@/components/student/ResultsTable';
import { useTableState } from '@/hooks/useTableState';

/** The signed-in student's published results (only their own marks), with the tests still waiting for results above. */
export default function StudentResultsPage() {
  const table = useTableState({ pageSize: 10 });
  return (
    <Stack gap={5}>
      <PageHeader title="My results" breadcrumbs={[{ label: 'Home', to: '/' }, { label: 'Results' }]} />
      <AwaitingResultsCard />
      <ResultsTable table={table} />
    </Stack>
  );
}
