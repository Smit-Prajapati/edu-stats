import Chip from '@mui/material/Chip';
import type { ReactNode } from 'react';
import { styled, transient } from '@/styles/styled';

type Tone = 'accent' | 'neutral' | 'success' | 'warning' | 'danger';

interface BadgeProps {
  tone?: Tone;
  children: ReactNode;
}

const Pill = styled(Chip, { shouldForwardProp: transient })<{ $tone: Tone }>(({ theme, $tone }) => {
  const { colors } = theme.app;
  const palette = {
    accent: { bg: colors.primary, ink: colors.onPrimary },
    neutral: { bg: colors.surfaceSunken, ink: colors.textSecondary },
    success: { bg: colors.successSoft, ink: colors.success },
    warning: { bg: colors.warningSoft, ink: colors.warning },
    danger: { bg: colors.dangerSoft, ink: colors.danger },
  }[$tone];
  return {
    height: 'auto',
    padding: '1px 0',
    backgroundColor: palette.bg,
    color: palette.ink,
    fontSize: theme.app.typography.fontSize.xs,
    '& .MuiChip-label': { padding: '2px 10px' },
  };
});

/** Small status pill (Material UI Chip). */
export function Badge({ tone = 'neutral', children }: BadgeProps) {
  return <Pill size="small" label={children} $tone={tone} />;
}
