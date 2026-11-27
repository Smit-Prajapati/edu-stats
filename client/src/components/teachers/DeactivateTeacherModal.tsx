import { useEffect, useState } from 'react';
import { Button, Form, FormError, ListSkeleton, Modal, Select, Stack, Text } from '@/components/common';
import { useTeacherOptions } from '@/hooks/useTeacherOptions';
import { useDeactivateTeacher, useTeacherImpact } from '@/hooks/usePersonLifecycle';
import { normalizeError } from '@/services/api/apiError';
import { notificationService } from '@/services/notifications/notificationService';

interface Props {
  /** null = closed. */
  target: { id: string; name: string } | null;
  onClose: () => void;
}

/**
 * Deactivating a teacher: first shows what they are still responsible for. Every class they lead
 * needs a new class teacher; subjects may be handed over now or left unassigned and added back later.
 */
export function DeactivateTeacherModal({ target, onClose }: Props) {
  const impact = useTeacherImpact(target?.id ?? null);
  const { teachers } = useTeacherOptions();
  const deactivate = useDeactivateTeacher();
  const [classChoice, setClassChoice] = useState<Record<string, string>>({});
  const [subjectChoice, setSubjectChoice] = useState<Record<string, string>>({});
  const targetId = target?.id ?? null;
  useEffect(() => {
    if (targetId) {
      setClassChoice({});
      setSubjectChoice({});
    }
  }, [targetId]);

  const replacements = teachers.filter((t) => t.id !== target?.id);
  const replacementOptions = replacements.map((t) => ({ value: t.id, label: t.name }));
  const data = impact.data;
  const classes = data?.classTeacherOf ?? [];
  const subjects = data?.subjects ?? [];
  const missingClassTeacher = classes.some((c) => !classChoice[c.classId]);
  const noReplacementAvailable = classes.length > 0 && replacements.length === 0;

  const submit = () => {
    if (!target) return;
    deactivate.mutate(
      {
        id: target.id,
        input: {
          classTeachers: classes.map((c) => ({ classId: c.classId, teacherId: classChoice[c.classId]! })),
          subjects: subjects
            .filter((s) => subjectChoice[s.assignmentId])
            .map((s) => ({ assignmentId: s.assignmentId, teacherId: subjectChoice[s.assignmentId]! })),
        },
      },
      {
        onSuccess: () => {
          notificationService.show('success', `${target.name} has been deactivated.`);
          onClose();
        },
      },
    );
  };

  const close = () => {
    deactivate.reset();
    onClose();
  };

  return (
    <Modal open={target !== null} title={`Deactivate ${target?.name ?? ''}`} onClose={close}>
      {impact.isLoading ? (
        <ListSkeleton rows={2} />
      ) : impact.error || !data ? (
        <FormError>Could not check what this teacher is responsible for. Please try again.</FormError>
      ) : (
        <Form
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <Text variant="small" tone="secondary">
            They will no longer be able to sign in, and will be hidden from the teachers list. Their past tests and marks
            stay as they are. You can reactivate them later.
          </Text>

          {classes.length > 0 && (
            <Stack gap={3}>
              <Text variant="subheading" component="h3">Class teacher: choose a replacement</Text>
              {classes.map((c) => (
                <Select
                  key={c.classId}
                  label={`New class teacher for ${c.className}`}
                  value={classChoice[c.classId] ?? ''}
                  onChange={(v) => setClassChoice((prev) => ({ ...prev, [c.classId]: v }))}
                  options={replacementOptions}
                  noOptionsText="No teachers match"
                />
              ))}
              {noReplacementAvailable && <FormError>Add another teacher first: a class always needs a class teacher.</FormError>}
            </Stack>
          )}

          {subjects.length > 0 && (
            <Stack gap={3}>
              <Text variant="subheading" component="h3">Subjects they teach</Text>
              <Text variant="small" tone="secondary">Leave a subject unassigned to decide later. It will be removed from that class until you add it back.</Text>
              {subjects.map((s) => (
                <Select
                  key={s.assignmentId}
                  label={`${s.subjectName} in ${s.className}`}
                  hint="Leave empty to decide later (the subject is unassigned)."
                  value={subjectChoice[s.assignmentId] ?? ''}
                  onChange={(v) => setSubjectChoice((prev) => ({ ...prev, [s.assignmentId]: v }))}
                  options={replacementOptions}
                  noOptionsText="No teachers match"
                />
              ))}
            </Stack>
          )}

          {data.draftTests > 0 && (
            <Text variant="small" tone="secondary">
              {data.draftTests} unpublished {data.draftTests === 1 ? 'test' : 'tests'} will move to the new subject teacher, or
              to the class teacher.
            </Text>
          )}

          {deactivate.error && <FormError>{normalizeError(deactivate.error).message}</FormError>}
          <Button type="submit" variant="danger" fullWidth loading={deactivate.isPending} disabled={missingClassTeacher || noReplacementAvailable}>
            Deactivate teacher
          </Button>
          <Button type="button" variant="secondary" fullWidth onClick={close}>
            Cancel
          </Button>
        </Form>
      )}
    </Modal>
  );
}
