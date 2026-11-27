import { zodResolver } from '@hookform/resolvers/zod';
import Box from '@mui/material/Box';
import { Clock } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Navigate } from 'react-router-dom';
import { z } from 'zod';
import { AppLink, Button, Columns, Form, FormError, FormSelect, Input, Section, Stack, Text } from '@/components/common';
import { normalizeError } from '@/services/api/apiError';
import { useAuthStore } from '@/store/authStore';
import { styled } from '@/styles/styled';
import { GENDER_OPTIONS, genderForApi } from '@/utils/gender';
import { AuthFooter } from './LoginPage';
import { useRegisterSchool } from './useRegisterSchool';

const schema = z
  .object({
    schoolName: z.string().trim().min(2, 'Enter your school’s name.').max(100),
    principalName: z.string().trim().min(2, 'Enter your full name.').max(100),
    gender: z.string().optional(),
    email: z.string().trim().min(1, 'Enter your email.').email('Enter a valid email address.'),
    password: z.string().min(10, 'Use at least 10 characters.').max(100),
    yearName: z.string().trim().min(2, 'Enter a name like 2026-27.').max(40),
    startsOn: z.string().min(1, 'Choose a start date.'),
    endsOn: z.string().min(1, 'Choose an end date.'),
  })
  .refine((v) => !v.startsOn || !v.endsOn || v.endsOn > v.startsOn, {
    message: 'End date must be after the start date.',
    path: ['endsOn'],
  });
type Values = z.infer<typeof schema>;

/** On wide screens the submit button is capped and centred under the two columns. */
const Submit = styled(Box)(({ theme }) => ({
  [theme.breakpoints.up('md')]: { maxWidth: '22rem', width: '100%', margin: '0 auto' },
}));

const DoneIcon = styled(Box)(({ theme }) => ({
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: '3.5rem',
  height: '3.5rem',
  backgroundColor: theme.app.colors.primarySoft,
  color: theme.app.colors.accentText,
  borderRadius: theme.app.radius.full,
}));

const DoneText = styled(Box)({ maxWidth: '26rem' });

/** Sensible defaults: a June–March school year starting this year (editable). */
function defaultYear() {
  const year = new Date().getFullYear();
  return {
    yearName: `${year}-${String(year + 1).slice(2)}`,
    startsOn: `${year}-06-01`,
    endsOn: `${year + 1}-03-31`,
  };
}

export default function RegisterPage() {
  const status = useAuthStore((s) => s.status);
  const registerSchool = useRegisterSchool();
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: defaultYear() });

  if (status === 'authenticated') return <Navigate to="/" replace />;

  if (registerSchool.isSuccess) {
    return (
      <Stack gap={3} align="center">
        <DoneIcon>
          <Clock size={28} aria-hidden />
        </DoneIcon>
        <Text variant="heading" align="center">
          Registration submitted
        </Text>
        <DoneText>
          <Text tone="muted" align="center">
            Thank you. Your school is waiting for approval by the platform team. You will be able to sign in with the
            email and password you just chose once it has been approved.
          </Text>
        </DoneText>
        <AppLink to="/login">Back to sign in</AppLink>
      </Stack>
    );
  }

  const submit = (v: Values) =>
    registerSchool.mutate({
      schoolName: v.schoolName,
      principalName: v.principalName,
      gender: genderForApi(v.gender),
      email: v.email,
      password: v.password,
      academicYear: { name: v.yearName, startsOn: v.startsOn, endsOn: v.endsOn },
    });

  return (
    <Stack gap={6}>
      <Form onSubmit={handleSubmit(submit)}>
        {/* Two columns from `md`, so the whole form fits a normal laptop screen without scrolling. */}
        <Columns xs={1} md={2} gap={8}>
          <Stack gap={5}>
            <Section title="Your school">
              <Input label="School name" error={errors.schoolName?.message} {...register('schoolName')} />
            </Section>
            <Section title="Academic year">
              <Stack gap={5}>
                <Input label="Year name" error={errors.yearName?.message} {...register('yearName')} />
                <Columns xs={2} gap={3}>
                  <Input label="Starts" type="date" error={errors.startsOn?.message} {...register('startsOn')} />
                  <Input label="Ends" type="date" error={errors.endsOn?.message} {...register('endsOn')} />
                </Columns>
              </Stack>
            </Section>
          </Stack>
          <Section title="Principal account">
            <Stack gap={5}>
              <Input label="Your full name" autoComplete="name" error={errors.principalName?.message} {...register('principalName')} />
              <FormSelect control={control} name="gender" label="Gender (optional)" options={GENDER_OPTIONS} />
              <Input label="Email" type="email" autoComplete="username" error={errors.email?.message} {...register('email')} />
              <Input
                label="Password"
                type="password"
                autoComplete="new-password"
                hint="At least 10 characters."
                error={errors.password?.message}
                {...register('password')}
              />
            </Stack>
          </Section>
        </Columns>

        {registerSchool.error && <FormError>{normalizeError(registerSchool.error).message}</FormError>}
        <Submit>
          <Button type="submit" fullWidth loading={registerSchool.isPending}>
            Submit for approval
          </Button>
        </Submit>
      </Form>
      <AuthFooter>
        Already approved? <AppLink to="/login">Sign in</AppLink>
      </AuthFooter>
    </Stack>
  );
}
