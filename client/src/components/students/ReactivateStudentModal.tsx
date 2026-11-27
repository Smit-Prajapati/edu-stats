import { useEffect, useState } from 'react';
import { Button, Form, FormError, Modal, Select } from '@/components/common';
import { useReactivatePerson } from '@/hooks/usePersonLifecycle';
import { normalizeError } from '@/services/api/apiError';
import { notificationService } from '@/services/notifications/notificationService';
import type { ClassItem } from '@/types/domain';

interface Props {
  /** null = closed. */
  target: { id: string; name: string } | null;
  classes: ClassItem[];
  onClose: () => void;
}

/** Bringing a student back means putting them in a class again. */
export function ReactivateStudentModal({ target, classes, onClose }: Props) {
  const reactivate = useReactivatePerson('students');
  const [classId, setClassId] = useState('');
  const targetId = target?.id ?? null;
  useEffect(() => {
    if (targetId) setClassId('');
  }, [targetId]);

  const close = () => {
    reactivate.reset();
    onClose();
  };

  return (
    <Modal open={target !== null} title={`Reactivate ${target?.name ?? ''}`} onClose={close}>
      <Form
        onSubmit={(e) => {
          e.preventDefault();
          if (!target || !classId) return;
          reactivate.mutate(
            { id: target.id, classId },
            {
              onSuccess: () => {
                notificationService.show('success', `${target.name} is active again.`);
                close();
              },
            },
          );
        }}
      >
        <Select
          label="Class"
          value={classId}
          onChange={setClassId}
          options={classes.map((c) => ({ value: c.id, label: c.name }))}
          noOptionsText="No classes match"
        />
        {reactivate.error && <FormError>{normalizeError(reactivate.error).message}</FormError>}
        <Button type="submit" fullWidth loading={reactivate.isPending} disabled={!classId}>
          Reactivate student
        </Button>
      </Form>
    </Modal>
  );
}
