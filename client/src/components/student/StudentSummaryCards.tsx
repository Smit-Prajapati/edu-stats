import { Award, Coins, Star, Trophy } from 'lucide-react';
import { Button, Card, Columns, EmptyState, Stack, StatCard, Text } from '@/components/common';
import { useStudentSummary } from '@/pages/student/useStudentData';

/** The four cards at the top of a student home: points to spend, points earned, place in class, achievements. */
export function StudentSummaryCards() {
  const { data, isLoading, error, refetch } = useStudentSummary();

  if (error && !data) {
    return (
      <Card>
        <EmptyState
          title="Could not load your points"
          description="Please check your connection and try again."
          action={
            <Button size="sm" onClick={() => void refetch()}>
              Retry
            </Button>
          }
        />
      </Card>
    );
  }

  return (
    <Stack gap={3}>
      <Columns xs={2} lg={4} gap={3}>
        <StatCard label="Points to spend" icon={Coins} variant={0} to="/my-rewards" loading={isLoading} value={data?.balance} />
        <StatCard label="Points earned" icon={Star} variant={1} to="/my-points" loading={isLoading} value={data?.earned} />
        <StatCard label="Place in class" icon={Trophy} variant={2} to="/my-points" loading={isLoading} value={data?.rank ?? '–'} />
        <StatCard
          label="Achievements"
          icon={Award}
          variant={3}
          to="/my-points"
          loading={isLoading}
          value={data ? `${data.achievementsEarned} / ${data.achievementsTotal}` : undefined}
        />
      </Columns>
      {data && !data.inClass && (
        <Text variant="small" tone="muted">
          You are not in a class this year yet, so there are no class points to show.
        </Text>
      )}
      {data && data.inClass && data.rank === null && data.earned > 0 && (
        <Text variant="small" tone="muted">
          Every test and every good deed adds to your points. Keep going!
        </Text>
      )}
    </Stack>
  );
}
