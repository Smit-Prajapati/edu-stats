import { useEffect, useState } from 'react';
import { Button, Form, FormError, Input, Modal, Select, Text } from '@/components/common';
import { useDeactivateStudent } from '@/hooks/usePersonLifecycle';
import { normalizeError } from '@/services/api/apiError';
import { notificationService } from '@/services/notifications/notificationService';
import type { DeactivateStudentInput } from '@/services/school/schoolApi';

interface Props {
  /** null = closed. */
  target: { id: string; name: string } | null;
  onClose: () => void;
}

/** Deactivating a student: asks why, ends their enrolment and blocks sign-in. Published results are kept. */
export function DeactivateStudentModal({ target, onClose }: Props) {
  const deactivate = useDeactivateStudent();
  const [reason, setReason] = useState<DeactivateStudentInput['reason']>('left_school');
  const [note, setNote] = useState('');
  const targetId = target?.id ?? null;
  useEffect(() => {
    if (targetId) {
      setReason('left_school');
      setNote('');
    }
  }, [targetId]);

  const close = () => {
    deactivate.reset();
    onClose();
  };

  return (
    <Modal open={target !== null} title={`Deactivate ${target?.name ?? ''}`} onClose={close}>
      <Form
        onSubmit={(e) => {
          e.preventDefault();
          if (!target) return;
          deactivate.mutate(
            { id: target.id, input: { reason, note: note.trim() || undefined } },
            {
              onSuccess: () => {
                notificationService.show('success', `${target.name} has been deactivated.`);
                close();
              },
            },
          );
        }}
      >
        <Text variant="small" tone="secondary">
          They will no longer be able to sign in and will leave their class, so they disappear from marks entry and
          rankings from now on. Results already published stay in the history. You can reactivate them later.
        </Text>
        <Select
          label="Reason"
          value={reason}
          onChange={(v) => setReason((v || 'left_school') as typeof reason)}
          options={[
            { value: 'left_school', label: 'Left school' },
            { value: 'transferred', label: 'Transferred' },
            { value: 'other', label: 'Other' },
          ]}
        />
        <Input label="Note (optional)" maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} />
        {deactivate.error && <FormError>{normalizeError(deactivate.error).message}</FormError>}
        <Button type="submit" variant="danger" fullWidth loading={deactivate.isPending}>
          Deactivate student
        </Button>
        <Button type="button" variant="secondary" fullWidth onClick={close}>
          Cancel
        </Button>
      </Form>
    </Modal>
  );
}
