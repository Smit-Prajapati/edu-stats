import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Collapse from '@mui/material/Collapse';
import { TransitionGroup } from 'react-transition-group';
import { useNotificationStore } from '@/store/notificationStore';
import { styled } from '@/styles/styled';

const Viewport = styled(Box)(({ theme }) => ({
  position: 'fixed',
  right: theme.app.spacing[4],
  bottom: theme.app.spacing[4],
  left: theme.app.spacing[4],
  zIndex: theme.zIndex.snackbar,
  display: 'flex',
  justifyContent: 'flex-end',
  pointerEvents: 'none',
}));

const Stack = styled(TransitionGroup)({ width: 'min(100%, 24rem)' });

const Toast = styled(Alert)(({ theme }) => ({
  pointerEvents: 'auto',
  marginTop: theme.app.spacing[2],
  boxShadow: theme.app.shadows.raised,
  backgroundColor: theme.app.colors.surface,
  color: theme.app.colors.textPrimary,
  border: `1px solid currentColor`,
  alignItems: 'center',
}));

/** Toast notifications (Material UI Alert in a Collapse list): they slide in and out and stack. */
export function ToastViewport() {
  const items = useNotificationStore((s) => s.items);
  const dismiss = useNotificationStore((s) => s.dismiss);

  return (
    <Viewport aria-live="polite">
      <Stack>
        {items.map((n) => (
          <Collapse key={n.id}>
            <Toast severity={n.type} variant="outlined" role={n.type === 'error' ? 'alert' : 'status'} onClose={() => dismiss(n.id)}>
              {n.message}
            </Toast>
          </Collapse>
        ))}
      </Stack>
    </Viewport>
  );
}
