import { zodResolver } from '@hookform/resolvers/zod';
import { Trash2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import {
  AppLink,
  Button,
  Form,
  FormError,
  FormSelect,
  IconButton,
  List,
  ListRow,
  ListSkeleton,
  Modal,
  Section,
  Stack,
  Text,
} from '@/components/common';
import { useTeacherOptions } from '@/hooks/useTeacherOptions';
import { useClassSubjects } from '@/pages/classes/useClassesPageData';
import { useSubjectsPageData } from '@/pages/subjects/useSubjectsPageData';
import { normalizeError } from '@/services/api/apiError';

const schema = z.object({
  subjectId: z.string().min(1, 'Choose a subject.'),
  teacherId: z.string().min(1, 'Choose a teacher.'),
});
type Values = z.infer<typeof schema>;

interface Props {
  /** null = closed. */
  target: { id: string; name: string } | null;
  onClose: () => void;
}

/** Which subjects are taught in a class, and which teacher teaches each. */
export function ClassSubjectsModal({ target, onClose }: Props) {
  const { assigned, isLoading, assign, remove } = useClassSubjects(target?.id ?? null);
  const { subjects } = useSubjectsPageData();
  const { teachers } = useTeacherOptions();
  const { control, handleSubmit, reset } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { subjectId: '', teacherId: '' },
  });

  const assignedIds = new Set(assigned.map((a) => a.subjectId));
  const available = subjects.filter((s) => !assignedIds.has(s.id));

  const close = () => {
    reset();
    assign.reset();
    onClose();
  };

  return (
    <Modal open={target !== null} title={`Subjects in ${target?.name ?? ''}`} onClose={close}>
      <Stack gap={5}>
      {isLoading ? (
        <ListSkeleton rows={2} />
      ) : assigned.length === 0 ? (
        <Text variant="small" tone="muted">
          No subjects assigned to this class yet.
        </Text>
      ) : (
        <List>
          {assigned.map((a) => (
            <ListRow
              key={a.id}
              title={a.subjectName}
              subtitle={`Taught by ${a.teacherName}`}
              trailing={
                <IconButton aria-label={`Remove ${a.subjectName}`} onClick={() => remove.mutate(a.id)}>
                  <Trash2 size={16} />
                </IconButton>
              }
            />
          ))}
        </List>
      )}

      <Section title="Add a subject">
      {subjects.length === 0 ? (
        <Text variant="small" tone="muted">
          There are no subjects yet.{' '}
          <AppLink to="/subjects" onClick={close}>
            Create subjects first
          </AppLink>
          .
        </Text>
      ) : available.length === 0 ? (
        <Text variant="small" tone="muted">
          Every subject is already assigned to this class.
        </Text>
      ) : (
        <Form onSubmit={handleSubmit((v) => assign.mutate(v, { onSuccess: () => reset() }))}>
          <FormSelect
            control={control}
            name="subjectId"
            label="Subject"
            options={available.map((s) => ({ value: s.id, label: s.name }))}
            noOptionsText="No subjects match"
          />
          <FormSelect
            control={control}
            name="teacherId"
            label="Teacher"
            options={teachers.map((t) => ({ value: t.id, label: t.name }))}
            noOptionsText="No teachers match"
          />
          {assign.error && <FormError>{normalizeError(assign.error).message}</FormError>}
          <Button type="submit" fullWidth loading={assign.isPending}>
            Add subject
          </Button>
        </Form>
      )}
      </Section>
      </Stack>
    </Modal>
  );
}
