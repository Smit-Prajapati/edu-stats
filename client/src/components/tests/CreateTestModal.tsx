import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button, Form, FormError, FormSelect, Input, Modal } from '@/components/common';
import { useCreateTest } from '@/pages/tests/useTestsPageData';
import { normalizeError } from '@/services/api/apiError';
import type { TestOption } from '@/types/domain';

const schema = z
  .object({
    classId: z.string().min(1, 'Choose a class.'),
    subjectId: z.string().min(1, 'Choose a subject.'),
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

const today = () => new Date().toISOString().slice(0, 10);

interface Props {
  open: boolean;
  options: TestOption[];
  onClose: () => void;
}

export function CreateTestModal({ open, options, onClose }: Props) {
  const create = useCreateTest();
  const navigate = useNavigate();
  const { register, control, handleSubmit, reset, watch, formState: { errors } } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { classId: '', subjectId: '', type: 'weekly', date: today() },
  });

  const classId = watch('classId');
  const isCustom = watch('type') === 'custom';
  const classes = [...new Map(options.map((o) => [o.classId, o.className])).entries()];
  const subjects = options.filter((o) => o.classId === classId);

  const close = () => {
    reset();
    create.reset();
    onClose();
  };

  const submit = (values: Values) => {
    const v = schema.parse(values);
    create.mutate(
      { ...v, typeLabel: v.type === 'custom' ? v.typeLabel : undefined, description: v.description || undefined },
      {
        onSuccess: (test) => {
          close();
          navigate(`/tests/${test.id}`);
        },
      },
    );
  };

  return (
    <Modal open={open} title="Create test" onClose={close}>
      <Form onSubmit={handleSubmit(submit)}>
        <FormSelect
          control={control}
          name="classId"
          label="Class"
          options={classes.map(([id, name]) => ({ value: id, label: name }))}
          noOptionsText="No classes match"
        />
        <FormSelect
          control={control}
          name="subjectId"
          label={classId ? 'Subject' : 'Subject (choose a class first)'}
          disabled={!classId}
          options={subjects.map((s) => ({ value: s.subjectId, label: s.subjectName }))}
          noOptionsText="No subjects match"
        />
        <Input label="Test name" placeholder="Unit 3 test" error={errors.name?.message} {...register('name')} />
        <FormSelect control={control} name="type" label="Type" options={TYPES.map((t) => ({ value: t.value, label: t.label }))} />
        {isCustom && <Input label="Custom type name" error={errors.typeLabel?.message} {...register('typeLabel')} />}
        <Input label="Date" type="date" error={errors.date?.message} {...register('date')} />
        <Input label="Maximum marks" inputMode="decimal" error={errors.maxMarks?.message} {...register('maxMarks')} />
        <Input label="Description (optional)" error={errors.description?.message} {...register('description')} />
        {create.error && <FormError>{normalizeError(create.error).message}</FormError>}
        <Button type="submit" fullWidth loading={create.isPending}>
          Create test
        </Button>
      </Form>
    </Modal>
  );
}
