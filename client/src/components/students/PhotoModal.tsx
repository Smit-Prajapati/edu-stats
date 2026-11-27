import { useEffect, useState } from 'react';
import { Button, FormError, Modal, ProgressBar, Stack } from '@/components/common';
import { PhotoField } from '@/components/students/PhotoField';
import { useImageCompression } from '@/hooks/useImageCompression';
import { useUploadStudentPhoto } from '@/pages/students/useStudentPhoto';
import { normalizeError } from '@/services/api/apiError';
import { notificationService } from '@/services/notifications/notificationService';

interface Props {
  /** null = closed. */
  student: { id: string; name: string; photoUrl?: string | null } | null;
  onClose: () => void;
}

/**
 * Add or replace a student's photo. The picture is cropped and compressed in the browser first (see `PhotoField` and
 * `config/mediaConfig.ts`), then uploaded straight to Cloudinary; the server only signs and records it.
 */
export function PhotoModal({ student, onClose }: Props) {
  const picker = useImageCompression();
  const upload = useUploadStudentPhoto();
  const [progress, setProgress] = useState(0);

  // Start empty every time the dialog opens for a student.
  const studentId = student?.id;
  useEffect(() => {
    picker.reset();
    upload.reset();
    setProgress(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [studentId]);

  const ready = picker.state.status === 'ready' ? picker.state : null;

  const save = () => {
    if (!student || !ready) return;
    upload.mutate(
      { studentId: student.id, blob: ready.image.blob, onProgress: setProgress },
      {
        onSuccess: () => {
          notificationService.show('success', `Photo saved for ${student.name}.`);
          onClose();
        },
      },
    );
  };

  const uploading = upload.isPending;
  const preparing = picker.state.status === 'processing' || picker.busy;

  return (
    <Modal open={student !== null} title="Student photo" onClose={uploading ? () => undefined : onClose}>
      <Stack gap={5}>
        <PhotoField
          picker={picker}
          name={student?.name ?? ''}
          currentPhotoUrl={student?.photoUrl}
          idleText={student?.photoUrl ? 'Choose a new photo to replace this one.' : 'Choose a photo of the student.'}
          onPick={() => {
            upload.reset();
            setProgress(0);
          }}
          disabled={uploading}
        />

        {uploading && <ProgressBar value={progress} label={`Uploading photo, ${progress} percent`} />}
        {upload.error && <FormError>{normalizeError(upload.error).message}</FormError>}

        <Button fullWidth disabled={!ready || preparing} loading={uploading} onClick={save}>
          Save photo
        </Button>
        <Button variant="secondary" fullWidth disabled={uploading} onClick={onClose}>
          Cancel
        </Button>
      </Stack>
    </Modal>
  );
}
