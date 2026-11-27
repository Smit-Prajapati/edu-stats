import { useState } from 'react';
import { Button, Form, FormError, Input, Modal, Text } from '@/components/common';
import { useDecideRedemption } from '@/pages/rewards/useRedemptionsPageData';
import { normalizeError } from '@/services/api/apiError';
import { notificationService } from '@/services/notifications/notificationService';
import type { StaffRedemption } from '@/types/domain';
import { pointsText } from '@/utils/rewards';

interface Props {
  /** null = closed. */
  target: StaffRedemption | null;
  onClose: () => void;
}

/** Saying no to a request: a short reason is required (the student sees it) and the points go back to them. */
function RejectForm({ target, onClose }: { target: StaffRedemption; onClose: () => void }) {
  const decide = useDecideRedemption();
  const [reason, setReason] = useState('');
  const tooShort = reason.trim().length < 3;

  const submit = () =>
    decide.mutate(
      { id: target.id, decision: 'reject', reason: reason.trim() },
      {
        onSuccess: () => {
          notificationService.show('success', `Request rejected. ${pointsText(target.cost)} went back to ${target.studentName}.`);
          onClose();
        },
      },
    );

  return (
    <Form
      onSubmit={(e) => {
        e.preventDefault();
        if (!tooShort) submit();
      }}
    >
      <Text variant="small" tone="secondary">
        {target.studentName} asked for &quot;{target.rewardName}&quot;. They get their {pointsText(target.cost)} back and see your reason.
      </Text>
      <Input label="Reason" multiline rows={2} maxLength={200} autoFocus value={reason} onChange={(e) => setReason(e.target.value)} />
      {decide.error && <FormError>{normalizeError(decide.error).message}</FormError>}
      <Button type="submit" variant="danger" fullWidth disabled={tooShort} loading={decide.isPending}>
        Reject request
      </Button>
    </Form>
  );
}

export function RejectRedemptionModal({ target, onClose }: Props) {
  return (
    <Modal open={target !== null} title="Reject this request?" onClose={onClose}>
      {/* Keyed by the request so the reason starts empty every time the dialog opens. */}
      {target && <RejectForm key={target.id} target={target} onClose={onClose} />}
    </Modal>
  );
}
