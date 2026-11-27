import Box from '@mui/material/Box';
import type { ReactNode } from 'react';
import { styled, transient } from '@/styles/styled';

type Size = 'sm' | 'md' | 'lg';
type Tone = 'soft' | 'glass' | 'filled' | 'outline';

interface IconDiscProps {
  size?: Size;
  /** soft = tinted accent, glass = frosted (on coloured tiles), filled = solid accent, outline = empty ring. */
  tone?: Tone;
  children?: ReactNode;
}

const SIZE: Record<Size, string> = { sm: '1.75rem', md: '2.25rem', lg: '2.5rem' };

const Disc = styled(Box, { shouldForwardProp: transient })<{ $size: Size; $tone: Tone }>(({ theme, $size, $tone }) => {
  const { colors } = theme.app;
  const look = {
    soft: { bg: colors.primarySoft, ink: colors.accentText, border: 'transparent' },
    glass: { bg: colors.glass, ink: 'inherit', border: 'transparent' },
    filled: { bg: colors.primary, ink: colors.onPrimary, border: colors.primary },
    outline: { bg: 'transparent', ink: colors.onPrimary, border: colors.borderStrong },
  }[$tone];
  return {
    display: 'inline-flex',
    flexShrink: 0,
    alignItems: 'center',
    justifyContent: 'center',
    width: SIZE[$size],
    height: SIZE[$size],
    backgroundColor: look.bg,
    color: look.ink,
    border: `2px solid ${look.border}`,
    borderRadius: theme.app.radius.full,
  };
});

/** Round badge around an icon (list leading icons, stat tiles, checklist steps). Decorative: hidden from screen readers. */
export function IconDisc({ size = 'md', tone = 'soft', children }: IconDiscProps) {
  return (
    <Disc $size={size} $tone={tone} aria-hidden>
      {children}
    </Disc>
  );
}
