import Paper from '@mui/material/Paper';
import type { ReactNode } from 'react';
import { styled, transient } from '@/styles/styled';

interface CardProps {
  /** Pass false for content that supplies its own padding (tables, lists). */
  padded?: boolean;
  /** Soft tinted background instead of the plain surface. */
  soft?: boolean;
  /** Accessible name of the region. */
  label?: string;
  children?: ReactNode;
}

const Surface = styled(Paper, { shouldForwardProp: transient })<{ $padded: boolean; $soft: boolean }>(({ theme, $padded, $soft }) => ({
  padding: $padded ? theme.spacing(5) : 0,
  backgroundColor: $soft ? theme.app.colors.primarySoft : theme.app.colors.surface,
  border: `1px solid ${$soft ? 'transparent' : theme.app.colors.border}`,
  borderRadius: theme.app.radius.lg,
  boxShadow: 'none',
  overflow: 'hidden',
}));

/** Surface container (Material UI Paper). */
export function Card({ padded = true, soft = false, label, children }: CardProps) {
  return (
    <Surface role={label ? 'region' : undefined} aria-label={label} variant="outlined" $padded={padded} $soft={soft}>
      {children}
    </Surface>
  );
}
