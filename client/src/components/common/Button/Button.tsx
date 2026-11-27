import MuiButton, { type ButtonProps as MuiButtonProps } from '@mui/material/Button';
import MuiIconButton, { type IconButtonProps as MuiIconButtonProps } from '@mui/material/IconButton';
import { styled } from '@/styles/styled';

type Variant = 'primary' | 'secondary' | 'danger' | 'ghost';

export interface ButtonProps extends Omit<MuiButtonProps, 'variant' | 'color' | 'size'> {
  /** primary = yellow, secondary = outlined, danger = red, ghost = text only. */
  variant?: Variant;
  size?: 'md' | 'sm';
}

const MAP: Record<Variant, Pick<MuiButtonProps, 'variant' | 'color'>> = {
  primary: { variant: 'contained', color: 'primary' },
  secondary: { variant: 'outlined', color: 'secondary' },
  danger: { variant: 'contained', color: 'error' },
  ghost: { variant: 'text', color: 'secondary' },
};

/** The app's button (Material UI Button). `loading` shows a spinner and disables it. */
export function Button({ variant = 'primary', size = 'md', ...rest }: ButtonProps) {
  return <MuiButton {...MAP[variant]} size={size === 'sm' ? 'small' : 'medium'} {...rest} />;
}

const RoundIconButton = styled(MuiIconButton)(({ theme }) => ({
  width: '2.25rem',
  height: '2.25rem',
  flexShrink: 0,
  '&.Mui-disabled': { opacity: 0.4 },
  color: theme.app.colors.textSecondary,
}));

type IconButtonProps = Omit<MuiIconButtonProps, 'aria-label' | 'size' | 'color'> & { 'aria-label': string };

/** Round soft icon button (Material UI IconButton). An accessible name is required for icon-only controls. */
export function IconButton(props: IconButtonProps) {
  return <RoundIconButton {...props} />;
}
