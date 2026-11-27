import { useEffect, useState } from 'react';
import { Button, Form, FormError, Input, ListSkeleton, Modal, Text } from '@/components/common';
import { useDeletePerson, useStudentImpact, useTeacherImpact } from '@/hooks/usePersonLifecycle';
import { normalizeError } from '@/services/api/apiError';
import { notificationService } from '@/services/notifications/notificationService';
import type { PersonKind } from '@/services/school/schoolApi';

interface Props {
  kind: PersonKind;
  /** null = closed. */
  person: { id: string; name: string; username: string } | null;
  onClose: () => void;
  /** Offered when the person has records and cannot be deleted. */
  onDeactivateInstead: () => void;
}

/**
 * Permanent delete. Only possible when nothing refers to the person (added by mistake): the server
 * decides and the dialog explains. Typing the username guards against clicking the wrong row.
 */
export function DeleteAccountModal({ kind, person, onClose, onDeactivateInstead }: Props) {
  const teacherImpact = useTeacherImpact(kind === 'teachers' ? (person?.id ?? null) : null);
  const studentImpact = useStudentImpact(kind === 'students' ? (person?.id ?? null) : null);
  const impact = kind === 'teachers' ? teacherImpact : studentImpact;
  const remove = useDeletePerson(kind);
  const [typed, setTyped] = useState('');
  const personId = person?.id ?? null;
  useEffect(() => {
    if (personId) setTyped('');
  }, [personId]);

  const close = () => {
    remove.reset();
    onClose();
  };
  const matches = typed.trim().toLowerCase() === (person?.username ?? '').toLowerCase() && typed.trim() !== '';
  const noun = kind === 'teachers' ? 'teacher' : 'student';

  return (
    <Modal open={person !== null} title={`Delete ${person?.name ?? ''}`} onClose={close}>
      {impact.isLoading ? (
        <ListSkeleton rows={2} />
      ) : impact.error || !impact.data ? (
        <FormError>Could not check this {noun}. Please try again.</FormError>
      ) : !impact.data.canDelete ? (
        <Form onSubmit={(e) => e.preventDefault()}>
          <Text variant="small" tone="secondary">
            {person?.name} has {kind === 'teachers' ? 'classes, tests or marks' : 'results'} on record, so they cannot be
            deleted. Deactivate them instead: they lose access but the history stays correct.
          </Text>
          <Button
            type="button"
            fullWidth
            onClick={() => {
              close();
              onDeactivateInstead();
            }}
          >
            Deactivate instead
          </Button>
          <Button type="button" variant="secondary" fullWidth onClick={close}>
            Cancel
          </Button>
        </Form>
      ) : (
        <Form
          onSubmit={(e) => {
            e.preventDefault();
            if (!person || !matches) return;
            remove.mutate(
              { id: person.id, username: typed },
              {
                onSuccess: () => {
                  notificationService.show('success', `${person.name} has been deleted.`);
                  close();
                },
              },
            );
          }}
        >
          <Text variant="small" tone="secondary">
            This permanently removes {person?.name} and cannot be undone. It is meant for accounts added by mistake.
            Type <strong>{person?.username}</strong> to confirm.
          </Text>
          <Input label="Username" autoComplete="off" value={typed} onChange={(e) => setTyped(e.target.value)} />
          {remove.error && <FormError>{normalizeError(remove.error).message}</FormError>}
          <Button type="submit" variant="danger" fullWidth loading={remove.isPending} disabled={!matches}>
            Delete {noun}
          </Button>
          <Button type="button" variant="secondary" fullWidth onClick={close}>
            Cancel
          </Button>
        </Form>
      )}
    </Modal>
  );
}
