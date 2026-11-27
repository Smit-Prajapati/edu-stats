import { useNavigate } from 'react-router-dom';
import { Avatar, Button, Columns, PageHeader, Section, Stack } from '@/components/common';
import { AchievementsCard } from '@/components/student/AchievementsCard';
import { ClassLeaderboardCard } from '@/components/student/ClassLeaderboardCard';
import { ResultsTable } from '@/components/student/ResultsTable';
import { StudentSummaryCards } from '@/components/student/StudentSummaryCards';
import { UpcomingTestsCard } from '@/components/student/UpcomingTestsCard';
import { mediaConfig } from '@/config/mediaConfig';
import { useTableState } from '@/hooks/useTableState';
import { useAuthStore } from '@/store/authStore';
import { useStudentSummary } from './useStudentData';

const greeting = (): string => {
  const hour = new Date().getHours();
  return hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
};

/**
 * A student's home. Every block loads from its own small endpoint, so each one shows its own skeleton and a slow
 * part never holds up the others.
 */
export default function StudentHomePage() {
  const user = useAuthStore((s) => s.user);
  const navigate = useNavigate();
  const recent = useTableState({ pageSize: 5 });
  const summary = useStudentSummary(); // the same query as the cards below, so it is only fetched once

  return (
    <Stack gap={6}>
      <PageHeader
        title={`${greeting()}, ${user?.name.split(' ')[0] ?? ''}`}
        action={<Avatar name={user?.name ?? ''} src={summary.data?.photoUrl ?? user?.photoUrl} size={mediaConfig.avatarSizes.profile} />}
      />
      <StudentSummaryCards />
      <UpcomingTestsCard onSeeAll={() => navigate('/upcoming-tests')} />
      <Columns xs={1} lg={2} gap={5}>
        <ClassLeaderboardCard />
        <AchievementsCard limit={4} />
      </Columns>
      <Section title="Latest results">
        <ResultsTable table={recent} compact />
        <Button variant="secondary" size="sm" onClick={() => navigate('/results')}>
          See all results
        </Button>
      </Section>
    </Stack>
  );
}
