import { History, Plus, Settings2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Badge,
  Button,
  CheckboxFilter,
  Columns,
  DataTable,
  EmptyState,
  PageHeader,
  PersonCell,
  Row,
  RowActions,
  Select,
  Stack,
  Text,
  type DataColumn,
  type FilterOption,
} from '@/components/common';
import { AwardPointsModal } from '@/components/points/AwardPointsModal';
import { StudentPointsModal } from '@/components/points/StudentPointsModal';
import { useCheckboxFilter } from '@/hooks/useCheckboxFilter';
import { useClientTable } from '@/hooks/useClientTable';
import { useTableState } from '@/hooks/useTableState';
import { useAuthStore } from '@/store/authStore';
import type { LeaderboardBoard, LeaderboardPeriod, LeaderboardRow } from '@/types/domain';
import { sameIds } from '@/utils/points';
import { useLeaderboard } from './usePointsPageData';

const BOARDS: FilterOption[] = [
  { value: 'overall', label: 'Overall points' },
  { value: 'improvement', label: 'Most improved' },
];
const PERIODS: FilterOption[] = [
  { value: 'all', label: 'Whole year' },
  { value: 'month', label: 'Last 30 days' },
  { value: 'week', label: 'Last 7 days' },
];

type BoardRow = LeaderboardRow & { id: string };

const SORT_VALUES = {
  rank: (r: BoardRow) => r.rank,
  name: (r: BoardRow) => r.name,
  points: (r: BoardRow) => r.points,
};

/** Top 10 students by points. Only the top is ever shown: no bottom ranking, no individual marks. */
interface PointsViewProps {
  /** Show only this class: no class filter or column. Used by the class page. */
  classId?: string;
}

/** The points leaderboard. With a `classId` it is that class only (the class page). */
export function PointsView({ classId }: PointsViewProps) {
  const navigate = useNavigate();
  const permissions = useAuthStore((s) => s.user?.permissions) ?? [];
  const canAward = permissions.includes('points:award');
  const canManage = permissions.includes('points:manage');

  const table = useTableState({ pageSize: 50, sort: { id: 'rank', order: 'asc' } });
  const [board, setBoard] = useState<LeaderboardBoard>('overall');
  const [period, setPeriod] = useState<LeaderboardPeriod>('all');
  const [awarding, setAwarding] = useState(false);
  const [viewing, setViewing] = useState<{ id: string; name: string } | null>(null);

  // The class filter offers the classes the server says this user may see, which arrive with the leaderboard.
  const [classOptions, setClassOptions] = useState<FilterOption[]>([]);
  const classFilter = useCheckboxFilter(classOptions, table.resetPage);
  const { rows, classes, isLoading, error, refetch } = useLeaderboard({ board, period, classIds: classId ? [classId] : classFilter.param });
  useEffect(() => {
    setClassOptions((prev) =>
      sameIds(prev.map((o) => o.value), classes.map((c) => c.id)) ? prev : classes.map((c) => ({ value: c.id, label: c.name })),
    );
  }, [classes]);

  const data: BoardRow[] = rows.map((r) => ({ ...r, id: r.studentUserId }));
  const view = useClientTable(data, table, { sortValue: SORT_VALUES });

  const allColumns: DataColumn<BoardRow>[] = [
    {
      id: 'rank',
      header: 'Rank',
      width: '6rem',
      sortable: true,
      cell: (r) => <Badge tone={r.rank <= 3 ? 'accent' : 'neutral'}>{r.rank}</Badge>,
    },
    { id: 'name', header: 'Student', sortable: true, cell: (r) => <PersonCell name={r.name} photoUrl={r.photoUrl} /> },
    {
      id: 'class',
      header: 'Class',
      width: '11rem',
      hideBelow: 'sm',
      filter: <CheckboxFilter {...classFilter.bind('Class')} />,
      cell: (r) => r.className,
    },
    {
      id: 'points',
      header: 'Points',
      width: '8rem',
      align: 'right',
      sortable: true,
      cell: (r) => (
        <Text weight="semibold" tone="strong" component="span">
          {r.points}
        </Text>
      ),
    },
    {
      id: 'actions',
      header: '',
      width: '9rem',
      align: 'right',
      cell: (r) => (
        <RowActions>
          <Button size="sm" variant="secondary" startIcon={<History size={15} />} onClick={() => setViewing({ id: r.studentUserId, name: r.name })}>
            History
          </Button>
        </RowActions>
      ),
    },
  ];
  const columns = classId ? allColumns.filter((c) => c.id !== 'class') : allColumns;

  const awardButton = canAward ? (
    <Button size="sm" startIcon={<Plus size={18} />} onClick={() => setAwarding(true)}>
      Award points
    </Button>
  ) : null;

  return (
    <Stack gap={5}>
      {classId ? (
        awardButton && <Row justify="end">{awardButton}</Row>
      ) : (
        <PageHeader
          title="Points"
          breadcrumbs={[{ label: 'Dashboard', to: '/' }, { label: 'Points' }]}
          action={
            <Row gap={2} wrap>
              {canManage && (
                <Button size="sm" variant="secondary" startIcon={<Settings2 size={18} />} onClick={() => navigate('/points/rules')}>
                  Point rules
                </Button>
              )}
              {awardButton}
            </Row>
          }
        />
      )}

      <Columns xs={1} sm={2} md={4} gap={3}>
        <Select label="Leaderboard" options={BOARDS} value={board} onChange={(v) => v && setBoard(v as LeaderboardBoard)} />
        <Select label="Period" options={PERIODS} value={period} onChange={(v) => v && setPeriod(v as LeaderboardPeriod)} />
      </Columns>

      <DataTable
        label="Leaderboard"
        columns={columns}
        rows={view.rows}
        loading={isLoading}
        error={Boolean(error)}
        onRetry={() => void refetch()}
        sort={table.sort}
        onSortChange={table.setSort}
        empty={
          <EmptyState
            title={!classId && classFilter.isFiltered ? 'Nobody here yet' : 'No points yet'}
            description={
              !classId && classFilter.isFiltered
                ? 'Try a different class filter.'
                : 'Points are awarded automatically when a test result is published, or by hand with Award points.'
            }
            action={!classId && classFilter.isFiltered ? undefined : (awardButton ?? undefined)}
          />
        }
      />

      <AwardPointsModal open={awarding} onClose={() => setAwarding(false)} />
      <StudentPointsModal target={viewing} onClose={() => setViewing(null)} />
    </Stack>
  );
}

export default function PointsPage() {
  return <PointsView />;
}
