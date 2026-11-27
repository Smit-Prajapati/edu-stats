import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button, Form, FormError, FormSelect, Input, Modal } from '@/components/common';
import { useAwardableStudents, useAwardPoints } from '@/pages/points/usePointsPageData';
import { normalizeError } from '@/services/api/apiError';
import { notificationService } from '@/services/notifications/notificationService';

const schema = z.object({
  studentUserId: z.string().min(1, 'Choose a student.'),
  points: z
    .number({ message: 'Enter the points.' })
    .int('Use a whole number.')
    .min(-100, 'At least -100.')
    .max(100, 'At most 100.')
    .refine((v) => v !== 0, 'Points cannot be zero.'),
  reason: z.string().trim().min(3, 'Give a reason (at least 3 characters).').max(200, 'Use 200 characters or fewer.'),
});
type Values = z.infer<typeof schema>;

interface Props {
  open: boolean;
  onClose: () => void;
}

/** Give (or take away) points by hand. Every award is a ledger entry with the reason; nothing is overwritten. */
export function AwardPointsModal({ open, onClose }: Props) {
  const award = useAwardPoints();
  const { students } = useAwardableStudents(open);
  const { register, control, handleSubmit, reset, formState: { errors } } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { studentUserId: '', reason: '' },
  });

  const close = () => {
    reset();
    award.reset();
    onClose();
  };

  const submit = (v: Values) =>
    award.mutate(v, {
      onSuccess: () => {
        notificationService.show('success', 'Points awarded.');
        close();
      },
    });

  return (
    <Modal open={open} title="Award points" onClose={close}>
      <Form onSubmit={handleSubmit(submit)}>
        <FormSelect
          control={control}
          name="studentUserId"
          label="Student"
          options={students.map((s) => ({ value: s.id, label: s.className ? `${s.name} (${s.className})` : s.name }))}
          noOptionsText="No students match"
        />
        <Input
          label="Points"
          type="number"
          hint="Use a negative number to take points away (−100 to 100)."
          error={errors.points?.message}
          {...register('points', { valueAsNumber: true })}
        />
        <Input label="Reason" autoComplete="off" error={errors.reason?.message} {...register('reason')} />
        {award.error && <FormError>{normalizeError(award.error).message}</FormError>}
        <Button type="submit" fullWidth loading={award.isPending}>
          Award points
        </Button>
      </Form>
    </Modal>
  );
}
