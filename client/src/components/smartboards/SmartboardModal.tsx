import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button, CredentialsModal, Form, FormError, FormMultiSelect, FormSelect, Input, Modal } from '@/components/common';
import { useClassesPageData } from '@/pages/classes/useClassesPageData';
import { useCreateSmartboard, useUpdateSmartboard } from '@/pages/smartboards/useSmartboardsPageData';
import { normalizeError } from '@/services/api/apiError';
import { notificationService } from '@/services/notifications/notificationService';
import type { BoardShow, IssuedCredentials, SmartboardItem } from '@/types/domain';
import { SHOW_LABELS } from '@/utils/board';

const schema = z.object({
  name: z.string().trim().min(2, 'Enter a name for the board.').max(60),
  classIds: z.array(z.string()),
  show: z.enum(['combined', 'perClass', 'both']),
  slideSeconds: z.coerce.number().int('Use whole seconds.').min(5, 'At least 5 seconds.').max(120, 'At most 120 seconds.'),
});
type Values = z.input<typeof schema>;

const SHOW_OPTIONS = (Object.keys(SHOW_LABELS) as BoardShow[]).map((value) => ({ value, label: SHOW_LABELS[value] }));

interface Props {
  open: boolean;
  /** Pass a board to edit it; leave out to add a new one. */
  board?: SmartboardItem | null;
  onClose: () => void;
}

/** One form for adding and editing a smartboard: its name, the classes it shows and how it rotates. */
export function SmartboardModal({ open, board, onClose }: Props) {
  const create = useCreateSmartboard();
  const update = useUpdateSmartboard();
  const { classes } = useClassesPageData();
  const [issued, setIssued] = useState<{ name: string; credentials: IssuedCredentials } | null>(null);
  const editing = Boolean(board);
  const save = editing ? update : create;

  const { register, control, handleSubmit, reset, formState: { errors } } = useForm<Values, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    values: {
      name: board?.name ?? '',
      classIds: board?.classIds ?? [],
      show: board?.show ?? 'both',
      slideSeconds: board?.slideSeconds ?? 15,
    },
  });

  const close = () => {
    reset();
    create.reset();
    update.reset();
    onClose();
  };

  const submit = (values: z.output<typeof schema>) => {
    if (board) {
      update.mutate(
        { id: board.id, input: values },
        {
          onSuccess: () => {
            notificationService.show('success', 'Smartboard updated.');
            close();
          },
        },
      );
    } else {
      create.mutate(values, {
        onSuccess: ({ smartboard, credentials }) => {
          setIssued({ name: smartboard.name, credentials });
          close();
        },
      });
    }
  };

  return (
    <>
      <Modal open={open} title={editing ? 'Edit smartboard' : 'Add smartboard'} onClose={close}>
        <Form onSubmit={handleSubmit(submit)}>
          <Input label="Board name" placeholder="Class 6 board" autoComplete="off" error={errors.name?.message} autoFocus {...register('name')} />
          <FormMultiSelect
            control={control}
            name="classIds"
            label="Classes to show"
            placeholder="Whole school"
            hint="Tick one or more classes (for example all divisions of one standard). Leave empty to show the whole school."
            options={classes.map((c) => ({ value: c.id, label: c.name }))}
            noOptionsText="No classes match"
          />
          <FormSelect control={control} name="show" label="Leaderboards" options={SHOW_OPTIONS} />
          <Input
            label="Seconds per slide"
            type="number"
            inputMode="numeric"
            error={errors.slideSeconds?.message}
            {...register('slideSeconds')}
          />
          {save.error && <FormError>{normalizeError(save.error).message}</FormError>}
          <Button type="submit" fullWidth loading={save.isPending}>
            {editing ? 'Save changes' : 'Create smartboard'}
          </Button>
        </Form>
      </Modal>
      <CredentialsModal
        open={issued !== null}
        credentials={issued?.credentials ?? null}
        name={issued?.name ?? ''}
        description="Sign in with these on the smartboard's browser, on the normal sign-in page. You can view them again from this list."
        onClose={() => setIssued(null)}
      />
    </>
  );
}
