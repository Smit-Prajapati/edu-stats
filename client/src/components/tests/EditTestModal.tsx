import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button, Form, FormError, FormSelect, Input, Modal, Skeleton, Stack } from '@/components/common';
import { useUpdateTest } from '@/pages/tests/useTestDetail';
import { normalizeError } from '@/services/api/apiError';
import { testKeys, testsApi } from '@/services/tests/testsApi';
import type { TestDetail } from '@/types/domain';

const schema = z
  .object({
    name: z.string().trim().min(1, 'Enter a test name.').max(100),
    type: z.enum(['weekly', 'unit', 'monthly', 'midterm', 'final', 'custom']),
    typeLabel: z.string().trim().max(40).optional(),
    date: z.string().min(1, 'Choose a date.'),
    maxMarks: z.coerce.number({ message: 'Enter the maximum marks.' }).positive('Must be more than 0.').max(1000),
    description: z.string().trim().max(1000).optional(),
  })
  .refine((v) => v.type !== 'custom' || Boolean(v.typeLabel), { message: 'Name the custom type.', path: ['typeLabel'] });
type Values = z.input<typeof schema>;

const TYPES: { value: Values['type']; label: string }[] = [
  { value: 'weekly', label: 'Weekly test' },
  { value: 'unit', label: 'Unit test' },
  { value: 'monthly', label: 'Monthly test' },
  { value: 'midterm', label: 'Midterm exam' },
  { value: 'final', label: 'Final exam' },
  { value: 'custom', label: 'Custom…' },
];

const EMPTY: Values = { name: '', type: 'weekly', typeLabel: '', date: '', maxMarks: '', description: '' };

const toValues = (test: TestDetail['test']): Values => ({
  name: test.name,
  type: test.type,
  typeLabel: test.typeLabel,
  date: new Date(test.date).toISOString().slice(0, 10),
  maxMarks: test.maxMarks,
  description: test.description,
});

interface Props {
  open: boolean;
  /** The test to edit; its details are loaded here (from the cache when the test page is already open). */
  testId: string;
  onClose: () => void;
}

/** Edits a draft test. The class and subject stay as they were: the marks already belong to them. */
export function EditTestModal({ open, testId, onClose }: Props) {
  const update = useUpdateTest(testId);
  const detail = useQuery({
    queryKey: testKeys.detail(testId),
    queryFn: ({ signal }) => testsApi.get(testId, signal),
    enabled: open && Boolean(testId),
  });
  const loaded = Boolean(detail.data);

  const { register, control, handleSubmit, reset, watch, formState: { errors } } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: EMPTY,
  });
  const isCustom = watch('type') === 'custom';

  // Start from the saved values each time the dialog opens (and once they have arrived), never while typing.
  useEffect(() => {
    if (!open) return;
    update.reset();
    reset(detail.data ? toValues(detail.data.test) : EMPTY);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, loaded]);

  const submit = (values: Values) => {
    const v = schema.parse(values);
    update.mutate(
      { ...v, typeLabel: v.type === 'custom' ? v.typeLabel : undefined, description: v.description ?? '' },
      { onSuccess: onClose },
    );
  };

  return (
    <Modal open={open} title="Edit test" onClose={onClose}>
      {!loaded ? (
        detail.error ? (
          <FormError>{normalizeError(detail.error).message}</FormError>
        ) : (
          <Stack gap={3}>
            <Skeleton height="3.5rem" />
            <Skeleton height="3.5rem" />
            <Skeleton height="3.5rem" />
          </Stack>
        )
      ) : (
        <Form onSubmit={handleSubmit(submit)}>
          <Input label="Test name" error={errors.name?.message} {...register('name')} />
          <FormSelect control={control} name="type" label="Type" options={TYPES.map((t) => ({ value: t.value, label: t.label }))} />
          {isCustom && <Input label="Custom type name" error={errors.typeLabel?.message} {...register('typeLabel')} />}
          <Input label="Date" type="date" error={errors.date?.message} {...register('date')} />
          <Input label="Maximum marks" inputMode="decimal" error={errors.maxMarks?.message} {...register('maxMarks')} />
          <Input label="Description (optional)" error={errors.description?.message} {...register('description')} />
          {update.error && <FormError>{normalizeError(update.error).message}</FormError>}
          <Button type="submit" fullWidth loading={update.isPending}>
            Save changes
          </Button>
        </Form>
      )}
    </Modal>
  );
}
