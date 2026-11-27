import { Award, Lock } from 'lucide-react';
import { Badge, DataTable, EmptyState, IconCell, Section, type DataColumn } from '@/components/common';
import { useStudentAchievements } from '@/pages/student/useStudentData';
import type { StudentAchievement } from '@/types/domain';

interface Props {
  /** Home page: only a few, earned ones first. The points page shows the whole catalogue. */
  limit?: number;
}

type Row = StudentAchievement & { id: string };

const formatDate = (iso: string) => new Date(iso).toLocaleDateString(undefined, { dateStyle: 'medium' });

const COLUMNS: DataColumn<Row>[] = [
  {
    id: 'title',
    header: 'Achievement',
    cell: (a) => <IconCell icon={a.earned ? <Award size={18} /> : <Lock size={18} />} title={a.title} subtitle={a.description} />,
  },
  { id: 'date', header: 'Earned on', width: '11rem', hideBelow: 'sm', cell: (a) => (a.earned && a.awardedAt ? formatDate(a.awardedAt) : '–') },
  { id: 'status', header: 'Status', width: '9rem', cell: (a) => <Badge tone={a.earned ? 'success' : 'neutral'}>{a.earned ? 'Earned' : 'To unlock'}</Badge> },
];

/** Earned achievements, and the ones still to unlock. Nothing is ever taken away once earned. */
export function AchievementsCard({ limit }: Props) {
  const { data, isLoading, error, refetch } = useStudentAchievements();

  const sorted = [...(data ?? [])].sort((a, b) => Number(b.earned) - Number(a.earned));
  const rows: Row[] = (limit ? sorted.slice(0, limit) : sorted).map((a) => ({ ...a, id: a.key }));

  return (
    <Section title="Achievements">
      <DataTable
        label="Achievements"
        columns={COLUMNS}
        rows={rows}
        loading={isLoading}
        error={Boolean(error && !data)}
        onRetry={() => void refetch()}
        empty={<EmptyState title="No achievements yet" description="They appear here as you earn them." />}
      />
    </Section>
  );
}
