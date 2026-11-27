import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button, Columns, Form, FormError, FormSelect, Input, Modal, Text } from '@/components/common';
import { useUpdateTeacher } from '@/pages/teachers/useTeachersPageData';
import { normalizeError } from '@/services/api/apiError';
import { notificationService } from '@/services/notifications/notificationService';
import type { TeacherItem } from '@/types/domain';
import { GENDER_OPTIONS, genderForApi } from '@/utils/gender';

const schema = z.object({
  firstName: z.string().trim().min(1, 'Enter the first name.').max(50),
  lastName: z.string().trim().min(1, 'Enter the last name.').max(50),
  gender: z.string().optional(),
});
type Values = z.infer<typeof schema>;

interface Props {
  /** null = closed. */
  teacher: TeacherItem | null;
  onClose: () => void;
}

/** Change a teacher's name. Their username and password stay the same. */
export function EditTeacherModal({ teacher, onClose }: Props) {
  const update = useUpdateTeacher();
  const { register, control, handleSubmit, reset, formState: { errors } } = useForm<Values>({
    resolver: zodResolver(schema),
    values: { firstName: teacher?.firstName ?? '', lastName: teacher?.lastName ?? '', gender: teacher?.gender ?? '' },
  });

  const close = () => {
    reset();
    update.reset();
    onClose();
  };

  const submit = (v: Values) => {
    if (!teacher) return;
    update.mutate(
      { id: teacher.id, input: { firstName: v.firstName, lastName: v.lastName, gender: genderForApi(v.gender) } },
      {
        onSuccess: () => {
          notificationService.show('success', 'Teacher updated.');
          close();
        },
      },
    );
  };

  return (
    <Modal open={teacher !== null} title="Edit teacher" onClose={close}>
      <Form onSubmit={handleSubmit(submit)}>
        <Columns xs={1} sm={2} gap={3}>
          <Input label="First name" autoComplete="off" error={errors.firstName?.message} autoFocus {...register('firstName')} />
          <Input label="Last name" autoComplete="off" error={errors.lastName?.message} {...register('lastName')} />
        </Columns>
        <FormSelect control={control} name="gender" label="Gender (optional)" options={GENDER_OPTIONS} />
        <Text variant="small" tone="muted">
          Their username ({teacher?.username}) and password do not change when the name does.
        </Text>
        {update.error && <FormError>{normalizeError(update.error).message}</FormError>}
        <Button type="submit" fullWidth loading={update.isPending}>
          Save changes
        </Button>
      </Form>
    </Modal>
  );
}
