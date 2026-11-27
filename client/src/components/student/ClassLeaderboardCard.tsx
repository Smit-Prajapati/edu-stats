import { Badge, DataTable, EmptyState, PersonCell, Section, Text, Button, type DataColumn } from '@/components/common';
import { useStudentLeaderboard } from '@/pages/student/useStudentData';

interface Row {
  id: string;
  rank: number;
  name: string;
  photoUrl: string | null;
  points: number;
  isMe: boolean;
}

const COLUMNS: DataColumn<Row>[] = [
  { id: 'rank', header: 'Rank', width: '6rem', cell: (r) => <Badge tone={r.rank <= 3 ? 'accent' : 'neutral'}>{r.rank}</Badge> },
  { id: 'name', header: 'Student', cell: (r) => <PersonCell name={r.isMe ? `${r.name} (you)` : r.name} photoUrl={r.photoUrl} /> },
  {
    id: 'points',
    header: 'Points',
    width: '8rem',
    align: 'right',
    cell: (r) => (
      <Text weight="semibold" tone="strong" component="span">
        {r.points}
      </Text>
    ),
  },
];

/** Every student of the student's own class by points, most first. Names, photos and points only: never marks. */
export function ClassLeaderboardCard() {
  const { data, isLoading, error, refetch } = useStudentLeaderboard();
  const rows: Row[] = (data ?? []).map((r) => ({ ...r, id: `${r.rank}:${r.name}` }));

  return (
    <Section title="Class leaderboard">
      <DataTable
        label="Class leaderboard"
        columns={COLUMNS}
        rows={rows}
        loading={isLoading}
        error={Boolean(error && !data)}
        onRetry={() => void refetch()}
        empty={
          error && !data ? (
            <EmptyState
              title="Could not load the leaderboard"
              action={
                <Button size="sm" onClick={() => void refetch()}>
                  Retry
                </Button>
              }
            />
          ) : (
            <EmptyState title="No class list yet" description="You are not in a class yet, so there is no class list to show." />
          )
        }
      />
    </Section>
  );
}
