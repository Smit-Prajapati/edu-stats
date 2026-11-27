import { PageHeader, Stack } from '@/components/common';
import { UpcomingTestsTable } from '@/components/student/UpcomingTestsTable';
import { useTableState } from '@/hooks/useTableState';

/** The tests coming up for the signed-in student's class: never any marks. */
export default function StudentUpcomingPage() {
  const table = useTableState({ pageSize: 10 });
  return (
    <Stack gap={5}>
      <PageHeader title="Upcoming tests" breadcrumbs={[{ label: 'Home', to: '/' }, { label: 'Upcoming tests' }]} />
      <UpcomingTestsTable table={table} />
    </Stack>
  );
}
