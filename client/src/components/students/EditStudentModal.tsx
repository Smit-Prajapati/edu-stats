import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Camera } from 'lucide-react';
import { Avatar, Button, Columns, Form, FormError, FormSelect, Input, Modal, Row, Stack, Text } from '@/components/common';
import { mediaConfig } from '@/config/mediaConfig';
import { useUpdateStudent } from '@/pages/students/useStudentsPageData';
import { normalizeError } from '@/services/api/apiError';
import { notificationService } from '@/services/notifications/notificationService';
import type { ClassItem, StudentItem } from '@/types/domain';
import { GENDER_OPTIONS, genderForApi } from '@/utils/gender';

const schema = z.object({
  firstName: z.string().trim().min(1, 'Enter the first name.').max(50),
  middleName: z.string().trim().max(50).optional(),
  lastName: z.string().trim().min(1, 'Enter the last name.').max(50),
  rollNumber: z.string().trim().max(20).optional(),
  classId: z.string().min(1, 'Choose a class.'),
  gender: z.string().optional(),
});
type Values = z.infer<typeof schema>;

interface Props {
  /** null = closed. */
  student: StudentItem | null;
  classes: ClassItem[];
  /** Opens the photo dialog for this student. */
  onChangePhoto: (student: StudentItem) => void;
  onClose: () => void;
}

/** Change a student's photo, names, roll number or class. Their username and password stay the same. */
export function EditStudentModal({ student, classes, onChangePhoto, onClose }: Props) {
  const update = useUpdateStudent();
  const { register, control, handleSubmit, reset, formState: { errors } } = useForm<Values>({
    resolver: zodResolver(schema),
    values: {
      firstName: student?.firstName ?? '',
      middleName: student?.middleName ?? '',
      lastName: student?.lastName ?? '',
      rollNumber: student?.rollNumber ?? '',
      classId: student?.classId ?? '',
      gender: student?.gender ?? '',
    },
  });

  const close = () => {
    reset();
    update.reset();
    onClose();
  };

  const submit = (v: Values) => {
    if (!student) return;
    update.mutate(
      {
        id: student.id,
        input: {
          firstName: v.firstName,
          middleName: v.middleName || undefined,
          lastName: v.lastName,
          rollNumber: v.rollNumber || undefined,
          classId: v.classId,
          gender: genderForApi(v.gender),
        },
      },
      {
        onSuccess: () => {
          notificationService.show('success', 'Student updated.');
          close();
        },
      },
    );
  };

  return (
    <Modal open={student !== null} title="Edit student" onClose={close}>
      <Form onSubmit={handleSubmit(submit)}>
        <Row gap={4}>
          <Avatar name={student?.name ?? ''} src={student?.photoUrl} size={mediaConfig.avatarSizes.profile} />
          <Stack gap={2} align="start">
            <Text variant="small" tone="muted">
              {student?.photoUrl ? 'Photo' : 'No photo yet'}
            </Text>
            <Button type="button" size="sm" variant="secondary" startIcon={<Camera size={16} />} onClick={() => student && onChangePhoto(student)}>
              {student?.photoUrl ? 'Change photo' : 'Add photo'}
            </Button>
          </Stack>
        </Row>
        <Columns xs={1} sm={3} gap={3}>
          <Input label="First name" autoComplete="off" error={errors.firstName?.message} autoFocus {...register('firstName')} />
          <Input label="Middle name" autoComplete="off" error={errors.middleName?.message} {...register('middleName')} />
          <Input label="Last name" autoComplete="off" error={errors.lastName?.message} {...register('lastName')} />
        </Columns>
        <FormSelect
          control={control}
          name="classId"
          label="Class"
          options={classes.map((c) => ({ value: c.id, label: c.name }))}
          noOptionsText="No classes match"
        />
        <FormSelect control={control} name="gender" label="Gender (optional)" options={GENDER_OPTIONS} />
        <Input label="Roll number (optional)" error={errors.rollNumber?.message} {...register('rollNumber')} />
        <Text variant="small" tone="muted">
          Their username ({student?.username}) and password do not change when the name does.
        </Text>
        {update.error && <FormError>{normalizeError(update.error).message}</FormError>}
        <Button type="submit" fullWidth loading={update.isPending}>
          Save changes
        </Button>
      </Form>
    </Modal>
  );
}
