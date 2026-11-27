import { lightShadows, palette } from '../tokens';
import { baseTheme } from './baseTheme';

const colorNames = [
  'background',
  'surface',
  'surfaceAlt',
  'surfaceSunken',
  'border',
  'borderStrong',
  'textStrong',
  'textPrimary',
  'textSecondary',
  'textMuted',
  'textFaint',
  'primary',
  'primaryHover',
  'primarySoft',
  'onPrimary',
  'accentText',
  'focusRing',
  'skeleton',
  'success',
  'successSoft',
  'warning',
  'warningSoft',
  'danger',
  'dangerSoft',
  'info',
  'infoSoft',
  'glass',
  'glassBorder',
  'overlay',
] as const;

/** Semantic colour roles. Both themes must define every one of them. */
export type ThemeColors = Record<(typeof colorNames)[number], string>;

export interface VariantColor {
  bg: string;
  ink: string;
}

/** The colours the smartboard scene draws with (accent lines, medals, glow). Only board themes set them. */
export interface BoardAccent {
  glow: string;
  goldDim: string;
  deep: string;
  gold: string;
  medals: Record<1 | 2 | 3, string>;
  /** How panels are drawn: lines that fade out at their ends (Obsidian) or solid raised cards (Daylight). */
  panels: 'faded' | 'solid';
  /** Solid podium blocks (Daylight): the face, the darker edge standing behind it, and the numeral colour. */
  blocks?: Record<1 | 2 | 3, { face: string; edge: string; ink: string }>;
}

export interface AppTheme {
  mode: 'light' | 'dark';
  spacing: typeof baseTheme.spacing;
  typography: typeof baseTheme.typography;
  radius: typeof baseTheme.radius;
  sizes: typeof baseTheme.sizes;
  transitions: typeof baseTheme.transitions;
  zIndex: typeof baseTheme.zIndex;
  shadows: Record<'pill' | 'card' | 'raised', string>;
  colors: ThemeColors;
  /** Pink / yellow / blue / green identity colours for stat cards and avatars. */
  variants: readonly VariantColor[];
  /** Set by the smartboard themes; every other theme leaves it out. */
  board?: BoardAccent;
}

const wash = (color: string) => `color-mix(in srgb, ${color} 14%, transparent)`;

export const lightTheme: AppTheme = {
  ...baseTheme,
  mode: 'light',
  shadows: lightShadows,
  variants: palette.variants.light,
  colors: {
    background: palette.white,
    surface: palette.white,
    surfaceAlt: palette.grey[50],
    surfaceSunken: palette.grey[100],
    border: palette.grey[200],
    borderStrong: palette.grey[300],
    textStrong: palette.black,
    textPrimary: palette.grey[800],
    textSecondary: palette.grey[700],
    textMuted: palette.grey[500],
    textFaint: palette.grey[400],
    primary: palette.accent.base,
    primaryHover: palette.accent.strong,
    primarySoft: palette.accent.tint,
    onPrimary: palette.accent.ink,
    accentText: palette.accent.textOnLight,
    focusRing: palette.accent.strong,
    skeleton: palette.grey[200],
    success: palette.success.light,
    successSoft: wash(palette.success.light),
    warning: palette.warning.light,
    warningSoft: wash(palette.warning.light),
    danger: palette.danger.light,
    dangerSoft: wash(palette.danger.light),
    info: palette.info.light,
    infoSoft: wash(palette.info.light),
    glass: 'rgba(255, 255, 255, 0.72)',
    glassBorder: 'rgba(0, 0, 0, 0.08)',
    overlay: 'rgba(0, 0, 0, 0.342)',
  },
};
