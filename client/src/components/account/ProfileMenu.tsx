import Box from '@mui/material/Box';
import ButtonBase from '@mui/material/ButtonBase';
import Popover from '@mui/material/Popover';
import { KeyRound, LogOut } from 'lucide-react';
import { useState } from 'react';
import { ChangePasswordModal } from '@/components/account/ChangePasswordModal';
import { Avatar, Badge, Button, Stack, Text } from '@/components/common';
import { mediaConfig } from '@/config/mediaConfig';
import { useLogout } from '@/hooks/useLogout';
import { useAuthStore } from '@/store/authStore';
import { styled } from '@/styles/styled';
import { ROLE_LABELS } from '@/utils/roleLabels';

/** The sidebar's profile button: avatar, name and role, full width, pinned to the bottom. */
const SideTrigger = styled(ButtonBase)(({ theme }) => ({
  width: '100%',
  justifyContent: 'flex-start',
  gap: theme.app.spacing[3],
  padding: theme.app.spacing[3],
  borderRadius: theme.app.radius.lg,
  textAlign: 'left',
  '&:hover, &[aria-expanded="true"]': { backgroundColor: theme.app.colors.surfaceSunken },
}));

/** The top bar's profile button (used when there is no sidebar). */
const CapsuleTrigger = styled(ButtonBase)(({ theme }) => ({
  height: theme.app.sizes.topbarHeight,
  gap: theme.app.spacing[2],
  padding: `0 ${theme.app.spacing[2]}`,
  borderRadius: theme.app.radius.sm,
  '&:hover': { backgroundColor: theme.app.colors.surfaceSunken },
}));

const Who = styled('span')({ display: 'flex', flexDirection: 'column', minWidth: 0, flex: 1 });

const Panel = styled(Box)(({ theme }) => ({
  width: 'min(20rem, 90vw)',
  padding: theme.app.spacing[5],
}));

const Fact = styled('div')(({ theme }) => ({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.app.spacing[1],
  minWidth: 0,
  wordBreak: 'break-word',
}));

interface ProfileMenuProps {
  /** `sidebar`: a wide button for the bottom of the sidebar. `capsule`: the small pill in the top bar. */
  variant: 'sidebar' | 'capsule';
  /** Sidebar variant only: show just the photo (the collapsed sidebar). */
  compact?: boolean;
  /** Runs when the popup closes because something was chosen (the phone drawer closes itself with it). */
  onNavigate?: () => void;
}

/**
 * The signed-in person: a button showing who they are, and a popup with all their details (name, role, email,
 * username) plus Change password and Sign out. Used at the bottom of the sidebar and the phone menu.
 */
export function ProfileMenu({ variant, compact = false, onNavigate }: ProfileMenuProps) {
  const user = useAuthStore((s) => s.user);
  const logout = useLogout();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [changingPassword, setChangingPassword] = useState(false);
  if (!user) return null;

  const close = () => setAnchor(null);
  const avatar = <Avatar name={user.name} src={user.photoUrl} size={mediaConfig.avatarSizes.header} />;
  const open = anchor !== null;
  const common = {
    'aria-label': `Account: ${user.name}`,
    'aria-haspopup': 'dialog' as const,
    'aria-expanded': open,
    onClick: (e: React.MouseEvent<HTMLElement>) => setAnchor(e.currentTarget),
  };

  const facts: { label: string; value: string }[] = [
    ...(user.email ? [{ label: 'Email', value: user.email }] : []),
    ...(user.username ? [{ label: 'Username', value: user.username }] : []),
  ];

  return (
    <>
      {variant === 'sidebar' ? (
        <SideTrigger {...common} title={compact ? user.name : undefined} style={compact ? { justifyContent: 'center' } : undefined}>
          {avatar}
          {!compact && (
            <Who>
              <Text variant="small" weight="medium" tone="strong" truncate>
                {user.name}
              </Text>
              <Text variant="caption" tone="muted" truncate>
                {ROLE_LABELS[user.role]}
              </Text>
            </Who>
          )}
        </SideTrigger>
      ) : (
        <CapsuleTrigger {...common}>{avatar}</CapsuleTrigger>
      )}

      <Popover
        open={open}
        anchorEl={anchor}
        onClose={close}
        anchorOrigin={variant === 'sidebar' ? { vertical: 'top', horizontal: 'left' } : { vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={variant === 'sidebar' ? { vertical: 'bottom', horizontal: 'left' } : { vertical: 'top', horizontal: 'right' }}
      >
        <Panel>
          <Stack gap={4}>
            <Stack gap={3} align="start">
              <Avatar name={user.name} src={user.photoUrl} size={mediaConfig.avatarSizes.profile} />
              <Stack gap={1} align="start">
                <Text variant="heading" weight="bold">
                  {user.name}
                </Text>
                <Badge tone="accent">{ROLE_LABELS[user.role]}</Badge>
              </Stack>
            </Stack>

            {facts.length > 0 && (
              <Stack gap={3}>
                {facts.map((f) => (
                  <Fact key={f.label}>
                    <Text variant="caption" tone="muted">
                      {f.label}
                    </Text>
                    <Text variant="small" tone="strong">
                      {f.value}
                    </Text>
                  </Fact>
                ))}
              </Stack>
            )}

            <Stack gap={2}>
              <Button
                variant="secondary"
                fullWidth
                startIcon={<KeyRound size={18} />}
                onClick={() => {
                  close();
                  setChangingPassword(true);
                }}
              >
                Change password
              </Button>
              <Button
                variant="danger"
                fullWidth
                startIcon={<LogOut size={18} />}
                loading={logout.isPending}
                onClick={() => {
                  close();
                  onNavigate?.();
                  logout.mutate();
                }}
              >
                Sign out
              </Button>
            </Stack>
          </Stack>
        </Panel>
      </Popover>
      <ChangePasswordModal open={changingPassword} onClose={() => setChangingPassword(false)} />
    </>
  );
}
