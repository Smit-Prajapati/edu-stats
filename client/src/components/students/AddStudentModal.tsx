import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button, Columns, CredentialsModal, Form, FormError, FormSelect, Input, Modal, ProgressBar } from '@/components/common';
import { PhotoField } from '@/components/students/PhotoField';
import { useImageCompression } from '@/hooks/useImageCompression';
import { useUploadStudentPhoto } from '@/pages/students/useStudentPhoto';
import { useCreateStudent } from '@/pages/students/useStudentsPageData';
import { normalizeError } from '@/services/api/apiError';
import { notificationService } from '@/services/notifications/notificationService';
import type { ClassItem, IssuedCredentials } from '@/types/domain';
import { GENDER_OPTIONS, genderForApi } from '@/utils/gender';

const schema = z.object({
  firstName: z.string().trim().min(1, 'Enter the first name.').max(50),
  middleName: z.string().trim().max(50).optional(),
  lastName: z.string().trim().min(1, 'Enter the last name.').max(50),
  rollNumber: z.string().trim().max(20).optional(),
  classId: z.string().min(1, 'Choose a class.'),
  gender: z.string().optional(),
});
type Values = z.infer<typeof schema>;

interface AddStudentModalProps {
  open: boolean;
  classes: ClassItem[];
  /** Pre-selects the class when the list is already filtered by one. */
  defaultClassId?: string;
  onClose: () => void;
}

export function AddStudentModal({ open, classes, defaultClassId, onClose }: AddStudentModalProps) {
  const create = useCreateStudent();
  const upload = useUploadStudentPhoto();
  const picker = useImageCompression();
  const [progress, setProgress] = useState(0);
  const [issued, setIssued] = useState<{ name: string; credentials: IssuedCredentials } | null>(null);
  const { register, control, handleSubmit, reset, watch, formState: { errors } } = useForm<Values>({
    resolver: zodResolver(schema),
    values: { firstName: '', middleName: '', lastName: '', rollNumber: '', classId: defaultClassId ?? '', gender: '' },
  });

  const firstName = watch('firstName');
  const lastName = watch('lastName');
  const ready = picker.state.status === 'ready' ? picker.state : null;
  const preparing = picker.state.status === 'processing' || picker.busy;
  const working = create.isPending || upload.isPending;

  const close = () => {
    reset();
    create.reset();
    upload.reset();
    picker.reset();
    setProgress(0);
    onClose();
  };

  const submit = async (v: Values) => {
    let created;
    try {
      created = await create.mutateAsync({
        firstName: v.firstName,
        middleName: v.middleName || undefined,
        lastName: v.lastName,
        rollNumber: v.rollNumber || undefined,
        classId: v.classId,
        gender: genderForApi(v.gender),
      });
    } catch {
      return; // the error shows under the form
    }
    const { student, credentials } = created;
    // The student exists now, so the photo can be attached. If it fails the student is kept: it can be added later.
    if (ready) {
      try {
        await upload.mutateAsync({ studentId: student.id, blob: ready.image.blob, onProgress: setProgress });
      } catch (err) {
        notificationService.show(
          'warning',
          `${student.name} was added, but the photo was not saved: ${normalizeError(err).message} You can add it from the list.`,
        );
      }
    }
    setIssued({ name: student.name, credentials });
    close();
  };

  return (
    <>
      <Modal open={open} title="Add student" onClose={close}>
        <Form onSubmit={handleSubmit(submit)}>
          <Columns xs={1} sm={3} gap={3}>
            <Input label="First name" autoComplete="off" error={errors.firstName?.message} autoFocus {...register('firstName')} />
            <Input label="Middle name" autoComplete="off" error={errors.middleName?.message} {...register('middleName')} />
            <Input label="Last name" autoComplete="off" error={errors.lastName?.message} {...register('lastName')} />
          </Columns>
          <FormSelect
            control={control}
            name="classId"
            label="Class"
            options={classes.map((c) => ({ value: c.id, label: c.name }))}
            noOptionsText="No classes match"
          />
          <FormSelect control={control} name="gender" label="Gender (optional)" options={GENDER_OPTIONS} />
          <Input
            label="Roll number (optional)"
            hint="A username and password are generated for you."
            error={errors.rollNumber?.message}
            {...register('rollNumber')}
          />
          <PhotoField
            picker={picker}
            name={[firstName, lastName].filter(Boolean).join(' ') || 'New student'}
            idleText="Photo (optional). You can also add it later."
            disabled={working}
          />
          {upload.isPending && <ProgressBar value={progress} label={`Uploading photo, ${progress} percent`} />}
          {create.error && <FormError>{normalizeError(create.error).message}</FormError>}
          <Button type="submit" fullWidth loading={working} disabled={preparing}>
            Create student
          </Button>
        </Form>
      </Modal>
      <CredentialsModal
        open={issued !== null}
        credentials={issued?.credentials ?? null}
        name={issued?.name ?? ''}
        onClose={() => setIssued(null)}
      />
    </>
  );
}
