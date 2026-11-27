import { BookOpen, CalendarClock, ClipboardList, GraduationCap } from 'lucide-react';
import { Badge, Columns, DataTable, EmptyState, PersonCell, Section, Stack, StatCard, Text, type DataColumn } from '@/components/common';
import { useClassSubjects } from '@/pages/classes/useClassesPageData';
import { useClassTestCount } from '@/pages/classes/useClassOverview';
import { useLeaderboard } from '@/pages/points/usePointsPageData';
import type { ClassItem, LeaderboardRow } from '@/types/domain';

interface Props {
  cls: ClassItem;
  /** The signed-in person may see tests (principals) / points. The cards and tables they cannot open are left out. */
  canSeeTests: boolean;
  canSeePoints: boolean;
  /** Given for teachers (their own subjects in this class); principals leave it out and it is read from the class. */
  subjectCount?: number;
}

type TopRow = LeaderboardRow & { id: string };

const TOP_COLUMNS: DataColumn<TopRow>[] = [
  { id: 'rank', header: 'Rank', width: '6rem', cell: (r) => <Badge tone={r.rank <= 3 ? 'accent' : 'neutral'}>{r.rank}</Badge> },
  { id: 'name', header: 'Student', cell: (r) => <PersonCell name={r.name} photoUrl={r.photoUrl} /> },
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

/** One class at a glance: counts that link to its tabs, and its top three by points. */
export function ClassOverview({ cls, canSeeTests, canSeePoints, subjectCount }: Props) {
  const tab = (id: string) => `/classes/${cls.id}?tab=${id}`;
  const { assigned, isLoading: loadingSubjects } = useClassSubjects(subjectCount === undefined ? cls.id : null);
  const upcoming = useClassTestCount(cls.id, 'draft', canSeeTests);
  const pending = useClassTestCount(cls.id, 'pending', canSeeTests);
  const board = useLeaderboard({ board: 'overall', period: 'all', classIds: [cls.id] });
  const top: TopRow[] = board.rows.slice(0, 3).map((r) => ({ ...r, id: r.studentUserId }));

  return (
    <Stack gap={6}>
      <Columns xs={2} lg={4} gap={3}>
        <StatCard label="Students" icon={GraduationCap} variant={0} to={tab('students')} value={cls.studentCount} />
        <StatCard label="Subjects" icon={BookOpen} variant={1} to={tab('subjects')} loading={loadingSubjects} value={subjectCount ?? assigned.length} />
        {canSeeTests && (
          <>
            <StatCard label="Upcoming tests" icon={CalendarClock} variant={2} to={tab('tests')} loading={upcoming.isLoading} value={upcoming.count} />
            <StatCard label="Marks pending" icon={ClipboardList} variant={3} to={tab('tests')} loading={pending.isLoading} value={pending.count} />
          </>
        )}
      </Columns>

      {canSeePoints && (
        <Section title="Top students">
          <DataTable
            label="Top students of the class"
            columns={TOP_COLUMNS}
            rows={top}
            loading={board.isLoading}
            error={Boolean(board.error)}
            onRetry={() => void board.refetch()}
            empty={<EmptyState title="No points yet" description="Points appear here as test results are published." />}
          />
        </Section>
      )}
    </Stack>
  );
}
