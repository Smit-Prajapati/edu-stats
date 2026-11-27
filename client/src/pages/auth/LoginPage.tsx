import { zodResolver } from '@hookform/resolvers/zod';
import type { ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { Navigate } from 'react-router-dom';
import { z } from 'zod';
import { AppLink, Button, Form, FormError, Input, Stack, Text } from '@/components/common';
import { normalizeError } from '@/services/api/apiError';
import { useAuthStore } from '@/store/authStore';
import { useLogin } from './useLogin';

const schema = z.object({
  identifier: z.string().trim().min(1, 'Enter your email or username.'),
  password: z.string().min(1, 'Enter your password.'),
});
type FormValues = z.infer<typeof schema>;

/** Small centred line under an auth form ("New school? Register..."). */
export function AuthFooter({ children }: { children: ReactNode }) {
  return (
    <Text variant="small" tone="muted" align="center">
      {children}
    </Text>
  );
}

export default function LoginPage() {
  const status = useAuthStore((s) => s.status);
  const login = useLogin();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  if (status === 'authenticated') return <Navigate to="/" replace />;

  return (
    <Stack gap={6}>
      <Form onSubmit={handleSubmit((values) => login.mutate(values))}>
        <Input label="Email or username" autoComplete="username" autoCapitalize="none" error={errors.identifier?.message} {...register('identifier')} />
        <Input
          label="Password"
          type="password"
          autoComplete="current-password"
          error={errors.password?.message}
          {...register('password')}
        />
        {login.error && <FormError>{normalizeError(login.error).message}</FormError>}
        <Button type="submit" fullWidth loading={login.isPending}>
          Sign in
        </Button>
      </Form>
      <AuthFooter>
        New school? <AppLink to="/register">Register your school</AppLink>
      </AuthFooter>
    </Stack>
  );
}
