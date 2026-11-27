import { darkShadows, palette } from '../tokens';
import { baseTheme } from './baseTheme';
import type { AppTheme } from './lightTheme';

const wash = (color: string) => `color-mix(in srgb, ${color} 18%, transparent)`;

export const darkTheme: AppTheme = {
  ...baseTheme,
  mode: 'dark',
  shadows: darkShadows,
  variants: palette.variants.dark,
  colors: {
    background: palette.dark.bg,
    surface: palette.dark.surface,
    surfaceAlt: palette.dark.surfaceAlt,
    surfaceSunken: palette.dark.surfaceSunken,
    border: palette.dark.border,
    borderStrong: palette.dark.borderStrong,
    textStrong: palette.white,
    textPrimary: palette.dark.text,
    textSecondary: palette.dark.textSoft,
    textMuted: palette.dark.textMuted,
    textFaint: palette.dark.textFaint,
    primary: palette.accent.base,
    primaryHover: palette.accent.strong,
    primarySoft: palette.accent.tintDark,
    onPrimary: palette.accent.ink,
    accentText: palette.accent.base,
    focusRing: palette.accent.base,
    skeleton: palette.dark.surfaceSunken,
    success: palette.success.dark,
    successSoft: wash(palette.success.dark),
    warning: palette.warning.dark,
    warningSoft: wash(palette.warning.dark),
    danger: palette.danger.dark,
    dangerSoft: wash(palette.danger.dark),
    info: palette.info.dark,
    infoSoft: wash(palette.info.dark),
    glass: 'rgba(30, 30, 32, 0.72)',
    glassBorder: 'rgba(255, 255, 255, 0.12)',
    overlay: 'rgba(0, 0, 0, 0.6)',
  },
};
