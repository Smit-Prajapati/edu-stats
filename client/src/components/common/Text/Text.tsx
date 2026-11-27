import Typography from '@mui/material/Typography';
import type { AriaRole, ElementType, ReactNode } from 'react';
import { styled, transient } from '@/styles/styled';

export type TextVariant = 'title' | 'heading' | 'subheading' | 'body' | 'small' | 'caption' | 'overline';
export type TextTone = 'strong' | 'primary' | 'secondary' | 'muted' | 'faint' | 'accent' | 'danger' | 'success' | 'inherit';

export interface TextProps {
  /** Type scale step. Defaults to "body". title/heading/subheading render h1/h2/h3. */
  variant?: TextVariant;
  tone?: TextTone;
  weight?: 'regular' | 'medium' | 'semibold' | 'bold';
  align?: 'left' | 'center' | 'right';
  /** One line, cut with an ellipsis. */
  truncate?: boolean;
  /** Fixed-width font (usernames, passwords). */
  mono?: boolean;
  /** Override the rendered element, e.g. "span" or "label". */
  component?: ElementType;
  id?: string;
  role?: AriaRole;
  htmlFor?: string;
  children?: ReactNode;
}

const MUI_VARIANT = {
  title: 'h1',
  heading: 'h2',
  subheading: 'h3',
  body: 'body1',
  small: 'body2',
  caption: 'caption',
  overline: 'overline',
} as const;

const Root = styled(Typography, { shouldForwardProp: transient })<{
  $tone: TextTone;
  $weight?: TextProps['weight'];
  $truncate?: boolean;
  $mono?: boolean;
}>(({ theme, $tone, $weight, $truncate, $mono }) => {
  const { colors, typography } = theme.app;
  const color = {
    strong: colors.textStrong,
    primary: colors.textPrimary,
    secondary: colors.textSecondary,
    muted: colors.textMuted,
    faint: colors.textFaint,
    accent: colors.accentText,
    danger: colors.danger,
    success: colors.success,
    inherit: 'inherit',
  }[$tone];
  return {
    color,
    ...($weight && { fontWeight: typography.fontWeight[$weight] }),
    ...($mono && { fontFamily: 'ui-monospace, Consolas, monospace', wordBreak: 'break-all' as const }),
    ...($truncate && { overflow: 'hidden', whiteSpace: 'nowrap' as const, textOverflow: 'ellipsis', minWidth: 0 }),
  };
});

/** All text goes through here: one type scale, tones from the theme, no ad-hoc font sizes. */
export function Text({ variant = 'body', tone, weight, truncate, mono, align, component, children, ...rest }: TextProps) {
  const defaultTone: TextTone = variant === 'title' || variant === 'heading' || variant === 'subheading' ? 'strong' : 'primary';
  const extra = (component ? { component } : {}) as object;
  return (
    <Root
      variant={MUI_VARIANT[variant]}
      $tone={tone ?? defaultTone}
      $weight={weight}
      $truncate={truncate}
      $mono={mono}
      align={align}
      {...extra}
      {...rest}
    >
      {children}
    </Root>
  );
}
