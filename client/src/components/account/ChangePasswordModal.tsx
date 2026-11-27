import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button, Form, FormError, Input, Modal } from '@/components/common';
import { normalizeError } from '@/services/api/apiError';
import { accountApi } from '@/services/auth/accountApi';
import { notificationService } from '@/services/notifications/notificationService';

const schema = z
  .object({
    currentPassword: z.string().min(1, 'Enter your current password.'),
    newPassword: z.string().min(8, 'Use at least 8 characters.').max(100),
    confirm: z.string().min(1, 'Repeat the new password.'),
  })
  .refine((v) => v.newPassword === v.confirm, { message: 'The passwords do not match.', path: ['confirm'] })
  .refine((v) => v.newPassword !== v.currentPassword, {
    message: 'Choose a password different from the current one.',
    path: ['newPassword'],
  });
type Values = z.infer<typeof schema>;

export function ChangePasswordModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const change = useMutation({
    mutationFn: (v: Values) => accountApi.changePassword(v.currentPassword, v.newPassword),
    meta: { silent: true }, // shown inline
  });
  const { register, handleSubmit, reset, formState: { errors } } = useForm<Values>({ resolver: zodResolver(schema) });

  const close = () => {
    reset();
    change.reset();
    onClose();
  };

  return (
    <Modal open={open} title="Change password" onClose={close}>
      <Form
        onSubmit={handleSubmit((v) =>
          change.mutate(v, {
            onSuccess: () => {
              notificationService.show('success', 'Your password has been changed.');
              close();
            },
          }),
        )}
      >
        <Input label="Current password" type="password" autoComplete="current-password" error={errors.currentPassword?.message} autoFocus {...register('currentPassword')} />
        <Input label="New password" type="password" autoComplete="new-password" hint="At least 8 characters." error={errors.newPassword?.message} {...register('newPassword')} />
        <Input label="Repeat new password" type="password" autoComplete="new-password" error={errors.confirm?.message} {...register('confirm')} />
        {change.error && <FormError>{normalizeError(change.error).message}</FormError>}
        <Button type="submit" fullWidth loading={change.isPending}>
          Change password
        </Button>
      </Form>
    </Modal>
  );
}
