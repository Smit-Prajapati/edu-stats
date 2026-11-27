import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button, Form, FormError, Input, Modal } from '@/components/common';
import { useCreateSubject, useUpdateSubject } from '@/pages/subjects/useSubjectsPageData';
import { normalizeError } from '@/services/api/apiError';
import type { SubjectItem } from '@/types/domain';

const schema = z.object({
  name: z.string().trim().min(1, 'Enter a subject name.').max(60),
  code: z.string().trim().max(10, 'Use 10 characters or fewer.').optional(),
});
type Values = z.infer<typeof schema>;

interface Props {
  open: boolean;
  /** Pass a subject to edit it; leave out to add a new one. */
  subject?: SubjectItem | null;
  onClose: () => void;
}

/** One form for adding and editing a subject. */
export function SubjectModal({ open, subject, onClose }: Props) {
  const create = useCreateSubject();
  const update = useUpdateSubject();
  const editing = Boolean(subject);
  const save = editing ? update : create;
  const { register, handleSubmit, reset, formState: { errors } } = useForm<Values>({
    resolver: zodResolver(schema),
    values: { name: subject?.name ?? '', code: subject?.code ?? '' },
  });

  const close = () => {
    reset();
    create.reset();
    update.reset();
    onClose();
  };

  const submit = (v: Values) => {
    const input = { name: v.name, code: v.code || undefined };
    if (subject) update.mutate({ id: subject.id, ...input }, { onSuccess: close });
    else create.mutate(input, { onSuccess: close });
  };

  return (
    <Modal open={open} title={editing ? 'Edit subject' : 'Add subject'} onClose={close}>
      <Form onSubmit={handleSubmit(submit)}>
        <Input label="Subject name" error={errors.name?.message} autoFocus {...register('name')} />
        <Input label="Short code (optional)" hint="For example MATH" error={errors.code?.message} {...register('code')} />
        {save.error && <FormError>{normalizeError(save.error).message}</FormError>}
        <Button type="submit" fullWidth loading={save.isPending}>
          {editing ? 'Save changes' : 'Add subject'}
        </Button>
      </Form>
    </Modal>
  );
}
