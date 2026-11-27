import { DataTable, EmptyState, Modal, Select, Stack, Text, type DataColumn, type SelectOption } from '@/components/common';
import { usePromotionStudents } from '@/pages/promotion/usePromotionData';
import type { PromotionClass, PromotionOutcome, PromotionStudent } from '@/types/domain';

interface Props {
  /** The class being looked at; null = closed. */
  cls: PromotionClass | null;
  /** The final class has no next class: its students leave unless they repeat. */
  final: boolean;
  /** Student id → what happens to them instead of the default. */
  value: Record<string, PromotionOutcome>;
  onChange: (next: Record<string, PromotionOutcome>) => void;
  onClose: () => void;
}

const optionsFor = (final: boolean): SelectOption[] => [
  { value: '', label: final ? 'Leaves' : 'Moves up' },
  { value: 'repeat', label: 'Repeats' },
  ...(final ? [] : [{ value: 'leave', label: 'Leaves' }]),
];

/** The students of one class, to choose who repeats it or leaves the school instead of moving on with the others. */
export function PromotionExceptionsModal({ cls, final, value, onChange, onClose }: Props) {
  const students = usePromotionStudents(cls?.id ?? null);
  const options = optionsFor(final);

  const set = (id: string, outcome: string) => {
    const next = { ...value };
    if (outcome === '') delete next[id];
    else next[id] = outcome as PromotionOutcome;
    onChange(next);
  };

  const columns: DataColumn<PromotionStudent>[] = [
    { id: 'name', header: 'Student', cell: (s) => s.name },
    { id: 'roll', header: 'Roll', width: '5rem', hideBelow: 'sm', cell: (s) => s.rollNumber || '–' },
    {
      id: 'outcome',
      header: 'Outcome',
      width: '14rem',
      cell: (s) => <Select label="What happens" options={options} value={value[s.id] ?? ''} onChange={(v) => set(s.id, v)} />,
    },
  ];

  return (
    <Modal open={cls !== null} title={cls ? `${cls.name}: exceptions` : 'Students'} onClose={onClose}>
      <Stack gap={3}>
        <Text variant="small" tone="secondary">
          {final
            ? 'Everyone in this class leaves the school. Choose students who stay in this class for another year.'
            : 'Everyone moves up together. Choose students who repeat this class or leave the school.'}
        </Text>
        <DataTable
          embedded
          label="Students of the class"
          columns={columns}
          rows={students.data ?? []}
          loading={students.isLoading}
          error={Boolean(students.error && !students.data)}
          onRetry={() => void students.refetch()}
          empty={<EmptyState title="No students" description="This class has no students this year." />}
        />
      </Stack>
    </Modal>
  );
}
