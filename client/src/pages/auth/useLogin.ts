import { useMutation } from '@tanstack/react-query';
import { useLocation, useNavigate } from 'react-router-dom';
import { Roles } from '@/types/auth';
import { authApi } from '@/services/auth/authApi';
import { sessionManager } from '@/services/session/sessionManager';

interface Credentials {
  identifier: string;
  password: string;
}

export function useLogin() {
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? '/';

  return useMutation({
    mutationFn: ({ identifier, password }: Credentials) => authApi.login(identifier, password),
    // The form renders the error inline, so no toast.
    meta: { silent: true },
    onSuccess: ({ user, accessToken }) => {
      sessionManager.start(user, accessToken);
      // A smartboard goes straight to its full-screen board.
      navigate(user.role === Roles.Display ? '/board' : from, { replace: true });
    },
  });
}
