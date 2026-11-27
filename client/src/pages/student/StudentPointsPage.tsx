import { Columns, PageHeader, Section, Stack } from '@/components/common';
import { AchievementsCard } from '@/components/student/AchievementsCard';
import { ClassLeaderboardCard } from '@/components/student/ClassLeaderboardCard';
import { PointsHistoryTable } from '@/components/student/PointsHistoryTable';
import { StudentSummaryCards } from '@/components/student/StudentSummaryCards';
import { useTableState } from '@/hooks/useTableState';

/** A student's points: the cards, the class top 10, every achievement and the full history. */
export default function StudentPointsPage() {
  const table = useTableState({ pageSize: 10 });
  return (
    <Stack gap={6}>
      <PageHeader title="My points" breadcrumbs={[{ label: 'Home', to: '/' }, { label: 'Points' }]} />
      <StudentSummaryCards />
      <Columns xs={1} lg={2} gap={5}>
        <ClassLeaderboardCard />
        <AchievementsCard />
      </Columns>
      <Section title="History">
        <PointsHistoryTable table={table} />
      </Section>
    </Stack>
  );
}
