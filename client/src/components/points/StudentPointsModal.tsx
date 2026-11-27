import { Badge, DataTable, EmptyState, FormError, ListSkeleton, Modal, Section, Stack, Text, type DataColumn } from '@/components/common';
import { useStudentPoints } from '@/pages/points/usePointsPageData';
import type { StudentPoints } from '@/types/domain';
import { normalizeError } from '@/services/api/apiError';
import { signedPoints } from '@/utils/points';

interface Props {
  /** null = closed. */
  target: { id: string; name: string } | null;
  onClose: () => void;
}

const formatDate = (iso: string) => new Date(iso).toLocaleDateString(undefined, { dateStyle: 'medium' });

type Achievement = StudentPoints['achievements'][number] & { id: string };
type Transaction = StudentPoints['transactions'][number];

const ACHIEVEMENT_COLUMNS: DataColumn<Achievement>[] = [
  { id: 'title', header: 'Achievement', cell: (a) => <Badge tone="accent">{a.title}</Badge> },
  { id: 'description', header: 'For', hideBelow: 'sm', cell: (a) => a.description },
  { id: 'date', header: 'Earned on', width: '9rem', cell: (a) => formatDate(a.awardedAt) },
];

const HISTORY_COLUMNS: DataColumn<Transaction>[] = [
  { id: 'date', header: 'Date', width: '9rem', cell: (t) => formatDate(t.createdAt) },
  {
    id: 'label',
    header: 'What',
    cell: (t) => (
      <Stack gap={0}>
        <Text weight="medium" tone="strong">
          {t.label}
        </Text>
        {[t.testName, t.reason].filter(Boolean).length > 0 && (
          <Text variant="small" tone="muted">
            {[t.testName, t.reason].filter(Boolean).join(' · ')}
          </Text>
        )}
      </Stack>
    ),
  },
  {
    id: 'points',
    header: 'Points',
    width: '6rem',
    align: 'right',
    cell: (t) => (
      <Text weight="semibold" tone={t.points < 0 ? 'danger' : 'success'} component="span">
        {signedPoints(t.points)}
      </Text>
    ),
  },
];

/** One student's points: the total, the achievements earned and the ledger of every award and correction. */
export function StudentPointsModal({ target, onClose }: Props) {
  const query = useStudentPoints(target?.id ?? null);
  const data = query.data;

  return (
    <Modal open={target !== null} title={`${target?.name ?? ''}: points`} onClose={onClose}>
      {query.isLoading ? (
        <ListSkeleton rows={4} />
      ) : query.error || !data ? (
        <FormError>{query.error ? normalizeError(query.error).message : 'Could not load the points.'}</FormError>
      ) : (
        <Stack gap={5}>
          <Stack gap={0}>
            <Text variant="title" component="p">
              {data.total}
            </Text>
            <Text variant="small" tone="muted">
              total points{data.student.className ? ` · ${data.student.className}` : ''}
            </Text>
          </Stack>

          <Section title="Achievements">
            <DataTable
              embedded
              label="Achievements"
              columns={ACHIEVEMENT_COLUMNS}
              rows={data.achievements.map((a) => ({ ...a, id: a.key }))}
              empty={<EmptyState title="No achievements yet" />}
            />
          </Section>

          <Section title="History">
            <DataTable
              embedded
              label="Points history"
              columns={HISTORY_COLUMNS}
              rows={data.transactions}
              empty={<EmptyState title="Nothing recorded yet" />}
            />
          </Section>
        </Stack>
      )}
    </Modal>
  );
}
