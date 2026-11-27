import Box from '@mui/material/Box';
import ButtonBase from '@mui/material/ButtonBase';
import Drawer from '@mui/material/Drawer';
import { Moon, Sun, X } from 'lucide-react';
import { IconButton, Stack, Text } from '@/components/common';
import { useThemeStore, type ThemeMode } from '@/store/themeStore';
import { alpha, styled, transient } from '@/styles/styled';
import { PRESETS } from '@/styles/presets';

const Panel = styled(Box)(({ theme }) => ({
  width: 'min(20rem, 92vw)',
  height: '100%',
  display: 'flex',
  flexDirection: 'column',
  backgroundColor: theme.app.colors.background,
}));

const Header = styled(Box)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  padding: `${theme.app.spacing[4]} ${theme.app.spacing[5]}`,
  borderBottom: `1px solid ${theme.app.colors.border}`,
}));

const Body = styled(Box)(({ theme }) => ({
  flex: 1,
  overflowY: 'auto',
  padding: theme.app.spacing[5],
}));

/** A small label above a group of options. */
const Label = styled(Box)(({ theme }) => ({
  alignSelf: 'flex-start',
  padding: `${theme.app.spacing[1]} ${theme.app.spacing[3]}`,
  borderRadius: theme.app.radius.pill,
  backgroundColor: theme.app.colors.textStrong,
  color: theme.app.colors.background,
  fontSize: theme.app.typography.fontSize.sm,
  fontWeight: theme.app.typography.fontWeight.semibold,
}));

const Group = styled(Box)(({ theme }) => ({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.app.spacing[3],
}));

const Grid = styled(Box, { shouldForwardProp: transient })<{ $columns: number }>(({ theme, $columns }) => ({
  display: 'grid',
  gridTemplateColumns: `repeat(${$columns}, 1fr)`,
  gap: theme.app.spacing[2],
  padding: theme.app.spacing[3],
  border: `1px solid ${theme.app.colors.border}`,
  borderRadius: theme.app.radius.md,
}));

const Option = styled(ButtonBase, { shouldForwardProp: transient })<{ $selected: boolean }>(({ theme, $selected }) => ({
  height: '4.5rem',
  display: 'flex',
  flexDirection: 'column',
  gap: theme.app.spacing[1],
  borderRadius: theme.app.radius.md,
  color: $selected ? theme.app.colors.accentText : theme.app.colors.textMuted,
  backgroundColor: $selected ? theme.app.colors.primarySoft : 'transparent',
  '&:hover': { backgroundColor: $selected ? theme.app.colors.primarySoft : theme.app.colors.surfaceSunken },
  fontSize: theme.app.typography.fontSize.xs,
  fontWeight: theme.app.typography.fontWeight.medium,
}));

/** The preset's mark: a small rounded square, the left part in the colour and the right part washed out. */
const Swatch = styled(Box, { shouldForwardProp: transient })<{ $color: string }>(({ theme, $color }) => ({
  width: '1.75rem',
  height: '1.75rem',
  borderRadius: theme.app.radius.xs,
  backgroundImage: `linear-gradient(90deg, ${$color} 0 38%, ${alpha($color, 0.42)} 38% 100%)`,
}));

const MODES: { id: ThemeMode; label: string; icon: typeof Sun }[] = [
  { id: 'light', label: 'Light', icon: Sun },
  { id: 'dark', label: 'Dark', icon: Moon },
];

interface Props {
  open: boolean;
  onClose: () => void;
}

/** Settings: light or dark mode and the colour preset. Saved on this device only. */
export function SettingsDrawer({ open, onClose }: Props) {
  const mode = useThemeStore((s) => s.mode);
  const preset = useThemeStore((s) => s.preset);
  const setMode = useThemeStore((s) => s.setMode);
  const setPreset = useThemeStore((s) => s.setPreset);

  return (
    <Drawer anchor="right" open={open} onClose={onClose} slotProps={{ paper: { 'aria-label': 'Settings' } as object }}>
      <Panel>
        <Header>
          <Text variant="heading" weight="semibold">
            Settings
          </Text>
          <IconButton aria-label="Close settings" onClick={onClose}>
            <X size={20} />
          </IconButton>
        </Header>
        <Body>
          <Stack gap={6}>
            <Group>
              <Label>Mode</Label>
              <Grid $columns={2}>
                {MODES.map(({ id, label, icon: Icon }) => (
                  <Option key={id} $selected={mode === id} aria-pressed={mode === id} onClick={() => setMode(id)}>
                    <Icon size={22} aria-hidden />
                    {label}
                  </Option>
                ))}
              </Grid>
            </Group>
            <Group>
              <Label>Presets</Label>
              <Grid $columns={3}>
                {PRESETS.map((p) => (
                  <Option key={p.id} $selected={preset === p.id} aria-pressed={preset === p.id} aria-label={`${p.label} preset`} onClick={() => setPreset(p.id)}>
                    <Swatch $color={p.base} />
                  </Option>
                ))}
              </Grid>
            </Group>
          </Stack>
        </Body>
      </Panel>
    </Drawer>
  );
}
