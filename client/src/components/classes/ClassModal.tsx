import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button, Form, FormError, FormSelect, Input, Modal } from '@/components/common';
import { useTeacherOptions } from '@/hooks/useTeacherOptions';
import { useCreateClass, useUpdateClass } from '@/pages/classes/useClassesPageData';
import { normalizeError } from '@/services/api/apiError';
import { notificationService } from '@/services/notifications/notificationService';
import type { ClassItem } from '@/types/domain';

const schema = z.object({
  name: z.string().trim().min(1, 'Enter a class name.').max(60),
  classTeacherId: z.string().min(1, 'Choose a class teacher.'),
});
type Values = z.infer<typeof schema>;

interface Props {
  open: boolean;
  /** Pass a class to edit it; leave out to add a new one. */
  cls?: ClassItem | null;
  onClose: () => void;
}

/** One form for adding and editing a class (name and class teacher). */
export function ClassModal({ open, cls, onClose }: Props) {
  const create = useCreateClass();
  const update = useUpdateClass();
  const { teachers } = useTeacherOptions();
  const editing = Boolean(cls);
  const save = editing ? update : create;
  const { register, control, handleSubmit, reset, formState: { errors } } = useForm<Values>({
    resolver: zodResolver(schema),
    values: { name: cls?.name ?? '', classTeacherId: cls?.classTeacher.id ?? '' },
  });

  const close = () => {
    reset();
    create.reset();
    update.reset();
    onClose();
  };

  const submit = (v: Values) => {
    if (cls) {
      update.mutate(
        { id: cls.id, ...v },
        {
          onSuccess: () => {
            notificationService.show('success', 'Class updated.');
            close();
          },
        },
      );
    } else {
      create.mutate(v, { onSuccess: close });
    }
  };

  return (
    <Modal open={open} title={editing ? 'Edit class' : 'Add class'} onClose={close}>
      <Form onSubmit={handleSubmit(submit)}>
        <Input
          label="Class name"
          placeholder="Grade 8-B"
          hint="Any naming works: Grade 8-B, Standard 10-A..."
          error={errors.name?.message}
          autoFocus
          {...register('name')}
        />
        <FormSelect
          control={control}
          name="classTeacherId"
          label="Class teacher"
          options={teachers.map((t) => ({ value: t.id, label: t.name }))}
          noOptionsText="No teachers match"
        />
        {save.error && <FormError>{normalizeError(save.error).message}</FormError>}
        <Button type="submit" fullWidth loading={save.isPending}>
          {editing ? 'Save changes' : 'Add class'}
        </Button>
      </Form>
    </Modal>
  );
}
