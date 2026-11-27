import type { ReactNode } from 'react';
import { Button } from '../Button/Button';
import { FormError } from '../Form/Form';
import { Stack } from '../Layout/Layout';
import { Modal } from '../Modal/Modal';
import { Text } from '../Text/Text';

interface ConfirmModalProps {
  open: boolean;
  title: string;
  /** What will happen, in plain words. */
  message: ReactNode;
  confirmLabel: string;
  /** Red confirm button for destructive actions. */
  danger?: boolean;
  loading?: boolean;
  /** Shown when the action failed (e.g. the server refused it). */
  error?: string;
  onConfirm: () => void;
  onClose: () => void;
}

/** "Are you sure?" dialog. The action itself stays with the caller. */
export function ConfirmModal({ open, title, message, confirmLabel, danger = false, loading = false, error, onConfirm, onClose }: ConfirmModalProps) {
  return (
    <Modal open={open} title={title} onClose={onClose}>
      <Stack gap={4}>
        <Text variant="small" tone="secondary">
          {message}
        </Text>
        {error && <FormError>{error}</FormError>}
        <Button variant={danger ? 'danger' : 'primary'} fullWidth loading={loading} onClick={onConfirm}>
          {confirmLabel}
        </Button>
        <Button variant="secondary" fullWidth onClick={onClose}>
          Cancel
        </Button>
      </Stack>
    </Modal>
  );
}
