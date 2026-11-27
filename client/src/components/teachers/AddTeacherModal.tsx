import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button, CredentialsModal, Form, FormError, FormSelect, Input, Modal } from '@/components/common';
import { useCreateTeacher } from '@/pages/teachers/useTeachersPageData';
import { normalizeError } from '@/services/api/apiError';
import type { IssuedCredentials } from '@/types/domain';
import { GENDER_OPTIONS, genderForApi } from '@/utils/gender';

const schema = z.object({
  firstName: z.string().trim().min(1, 'Enter the first name.').max(50),
  lastName: z.string().trim().min(1, 'Enter the last name.').max(50),
  gender: z.string().optional(),
});
type Values = z.infer<typeof schema>;

export function AddTeacherModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const create = useCreateTeacher();
  const [issued, setIssued] = useState<{ name: string; credentials: IssuedCredentials } | null>(null);
  const { register, control, handleSubmit, reset, formState: { errors } } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { firstName: '', lastName: '', gender: '' },
  });

  const close = () => {
    reset();
    create.reset();
    onClose();
  };

  const submit = (values: Values) =>
    create.mutate({ ...values, gender: genderForApi(values.gender) }, {
      onSuccess: ({ teacher, credentials }) => {
        setIssued({ name: teacher.name, credentials });
        close();
      },
    });

  return (
    <>
      <Modal open={open} title="Add teacher" onClose={close}>
        <Form onSubmit={handleSubmit(submit)}>
          <Input label="First name" autoComplete="off" error={errors.firstName?.message} autoFocus {...register('firstName')} />
          <Input
            label="Last name"
            autoComplete="off"
            hint="A username and password are generated for you."
            error={errors.lastName?.message}
            {...register('lastName')}
          />
          <FormSelect control={control} name="gender" label="Gender (optional)" options={GENDER_OPTIONS} />
          {create.error && <FormError>{normalizeError(create.error).message}</FormError>}
          <Button type="submit" fullWidth loading={create.isPending}>
            Create teacher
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
