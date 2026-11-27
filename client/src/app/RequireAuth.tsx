import Box from '@mui/material/Box';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { EmptyState, Skeleton, Stack } from '@/components/common';
import { useAuthStore } from '@/store/authStore';
import { styled } from '@/styles/styled';
import { Roles, type Role } from '@/types/auth';
import { STUDENT_PATHS } from './navigation';

const Loading = styled(Box)(({ theme }) => ({ padding: theme.app.spacing[8] }));

interface RequireAuthProps {
  /** Optional UI-level role gate. The API enforces the real authorization. */
  roles?: Role[];
  /** Optional UI-level permission gate (e.g. `points:manage`). The API enforces the real authorization. */
  permission?: string;
}

/** Protects routes from client state only; the server rejects anything unauthorised regardless. */
export function RequireAuth({ roles, permission }: RequireAuthProps) {
  const status = useAuthStore((s) => s.status);
  const role = useAuthStore((s) => s.user?.role);
  const permissions = useAuthStore((s) => s.user?.permissions);
  const location = useLocation();

  if (status === 'unknown') {
    return (
      <Loading>
        <Stack gap={3}>
          <Skeleton width="12rem" height="1.5rem" />
          <Skeleton height="6rem" />
        </Stack>
      </Loading>
    );
  }
  if (status === 'unauthenticated') {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  // A smartboard account has no dashboard: wherever it lands, it goes to its full-screen board.
  if (role === Roles.Display && location.pathname !== '/board') return <Navigate to="/board" replace />;
  // A student only has their own pages: any staff address sends them home.
  if (role === Roles.Student && !STUDENT_PATHS.includes(location.pathname)) return <Navigate to="/" replace />;
  if (roles && role && !roles.includes(role)) {
    return <EmptyState title="Access denied" description="You do not have access to this page." />;
  }
  if (permission && permissions && !permissions.includes(permission)) {
    return <EmptyState title="Access denied" description="You do not have access to this page." />;
  }
  return <Outlet />;
}
