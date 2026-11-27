import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { Button, Form, FormError, FormSwitch, Input, Modal } from '@/components/common';
import { useCreateReward, useUpdateReward } from '@/pages/rewards/useRewardsPageData';
import { normalizeError } from '@/services/api/apiError';
import { notificationService } from '@/services/notifications/notificationService';
import type { RewardItem } from '@/types/domain';

const schema = z.object({
  name: z.string().trim().min(2, 'Enter a name for the reward.').max(60),
  description: z.string().trim().max(200, 'At most 200 characters.'),
  cost: z.coerce.number().int('Use whole points.').min(1, 'A reward costs at least 1 point.').max(100000),
  limited: z.boolean(),
  stock: z.coerce.number().int('Use a whole number.').min(0, 'Cannot be negative.').max(100000),
  requiresApproval: z.boolean(),
});
type Values = z.input<typeof schema>;

interface Props {
  open: boolean;
  /** Pass a reward to edit it; leave out to add a new one. */
  reward?: RewardItem | null;
  onClose: () => void;
}

/** One form for adding and editing a reward. Changes apply to new requests only; earlier ones keep what they were. */
export function RewardModal({ open, reward, onClose }: Props) {
  const create = useCreateReward();
  const update = useUpdateReward();
  const editing = Boolean(reward);
  const save = editing ? update : create;

  const { register, control, handleSubmit, reset, formState: { errors } } = useForm<Values, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    values: {
      name: reward?.name ?? '',
      description: reward?.description ?? '',
      cost: reward?.cost ?? 20,
      limited: reward ? reward.stock !== null : false,
      stock: reward?.stock ?? 10,
      requiresApproval: reward?.requiresApproval ?? false,
    },
  });
  const limited = useWatch({ control, name: 'limited' });

  const close = () => {
    reset();
    create.reset();
    update.reset();
    onClose();
  };

  const submit = (v: z.output<typeof schema>) => {
    const input = { name: v.name, description: v.description, cost: v.cost, stock: v.limited ? v.stock : null, requiresApproval: v.requiresApproval };
    const done = {
      onSuccess: () => {
        notificationService.show('success', editing ? 'Reward updated.' : 'Reward added.');
        close();
      },
    };
    if (reward) update.mutate({ id: reward.id, input }, done);
    else create.mutate(input, done);
  };

  return (
    <Modal open={open} title={editing ? 'Edit reward' : 'Add reward'} onClose={close}>
      <Form onSubmit={handleSubmit(submit)}>
        <Input label="Reward name" placeholder="Homework pass" autoComplete="off" error={errors.name?.message} autoFocus {...register('name')} />
        <Input label="Description" multiline rows={2} placeholder="What the student gets" error={errors.description?.message} {...register('description')} />
        <Input label="Cost in points" type="number" inputMode="numeric" error={errors.cost?.message} {...register('cost')} />
        <FormSwitch control={control} name="limited" label="Limit how many can be redeemed" />
        {limited && <Input label="How many are left" type="number" inputMode="numeric" error={errors.stock?.message} {...register('stock')} />}
        <FormSwitch control={control} name="requiresApproval" label="A teacher or the principal must approve each request" />
        {save.error && <FormError>{normalizeError(save.error).message}</FormError>}
        <Button type="submit" fullWidth loading={save.isPending}>
          {editing ? 'Save changes' : 'Add reward'}
        </Button>
      </Form>
    </Modal>
  );
}
