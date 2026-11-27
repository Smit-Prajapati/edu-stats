import { Button } from '../Button/Button';
import { FormError } from '../Form/Form';
import { Stack } from '../Layout/Layout';
import { Modal } from '../Modal/Modal';
import { Text } from '../Text/Text';

interface UnsavedChangesModalProps {
  open: boolean;
  /** How many changes would be lost, for the message. */
  count: number;
  /** False when the changes cannot be saved from here (invalid values, or a reason is still needed). */
  canSave: boolean;
  saving?: boolean;
  /** Why saving failed, if it did. */
  error?: string;
  /** Save, then carry on to where the user was going. */
  onSave: () => void;
  /** Throw the changes away and carry on. */
  onDiscard: () => void;
  /** Stay on the page. */
  onStay: () => void;
}

/** Shown when someone leaves a page with unsaved edits: save and leave, discard and leave, or stay. */
export function UnsavedChangesModal({ open, count, canSave, saving = false, error, onSave, onDiscard, onStay }: UnsavedChangesModalProps) {
  return (
    <Modal open={open} title="Unsaved changes" onClose={onStay}>
      <Stack gap={4}>
        <Text variant="small" tone="secondary">
          {canSave
            ? `You have ${count} unsaved ${count === 1 ? 'change' : 'changes'}. Save them before you leave, or discard them.`
            : `You have ${count} unsaved ${count === 1 ? 'change' : 'changes'} that cannot be saved from here. Stay to finish them, or discard them.`}
        </Text>
        {error && <FormError>{error}</FormError>}
        {canSave && (
          <Button fullWidth loading={saving} onClick={onSave}>
            Save and leave
          </Button>
        )}
        <Button fullWidth variant="danger" disabled={saving} onClick={onDiscard}>
          Discard changes
        </Button>
        <Button fullWidth variant="secondary" disabled={saving} onClick={onStay}>
          Stay on this page
        </Button>
      </Stack>
    </Modal>
  );
}
