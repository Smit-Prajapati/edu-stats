import { darkShadows, palette } from '../tokens';
import { baseTheme } from './baseTheme';
import type { AppTheme, BoardAccent } from './lightTheme';

const b = palette.board;
const wash = (color: string) => `color-mix(in srgb, ${color} 18%, transparent)`;

/**
 * The smartboard's own theme: a dark black "scoreboard" called Obsidian: one gold colour, panels that fade out at their ends, no rounded blobs. It is applied only inside the
 * board screen (see `BoardStage`), whatever light or dark mode the rest of the app is in, so every common component
 * drawn on the board (Text, Skeleton, EmptyState, Avatar...) follows it without special cases.
 */
export const boardTheme: AppTheme = {
  ...baseTheme,
  board: undefined, // set below, once the accent exists
  mode: 'dark',
  shadows: darkShadows,
  variants: [{ bg: b.surfaceSunken, ink: b.gold }], // initials in gold only, never a rainbow
  colors: {
    background: b.bg,
    surface: b.surface,
    surfaceAlt: b.surfaceAlt,
    surfaceSunken: b.surfaceSunken,
    border: b.border,
    borderStrong: b.borderStrong,
    textStrong: palette.white,
    textPrimary: b.text,
    textSecondary: b.textSoft,
    textMuted: b.textMuted,
    textFaint: b.textFaint,
    primary: b.gold,
    primaryHover: b.goldStrong,
    primarySoft: wash(b.gold),
    onPrimary: b.goldInk,
    accentText: b.gold,
    focusRing: b.gold,
    skeleton: b.surfaceSunken,
    success: palette.success.dark,
    successSoft: wash(palette.success.dark),
    warning: palette.warning.dark,
    warningSoft: wash(palette.warning.dark),
    danger: palette.danger.dark,
    dangerSoft: wash(palette.danger.dark),
    info: palette.info.dark,
    infoSoft: wash(palette.info.dark),
    glass: 'rgba(12, 12, 12, 0.78)',
    glassBorder: 'rgba(255, 224, 166, 0.18)',
    overlay: 'rgba(0, 0, 0, 0.75)',
  },
};

/** The dark board's accent: Obsidian gold. */
const goldAccent: BoardAccent = {
  glow: b.glow,
  goldDim: b.goldDim,
  deep: b.deep,
  gold: b.gold,
  medals: b.medals,
  panels: 'faded',
};
boardTheme.board = goldAccent;

/** The accent a board component should draw with: the theme's own, or Obsidian gold. Always read it from the theme. */
export const boardAccentOf = (app: AppTheme): BoardAccent => app.board ?? goldAccent;

/**
 * The light board, called Daylight: the app's own light look (white surfaces, the brand colour chosen in Settings) with
 * the same layout, drawn as solid raised cards instead of fading lines. Pass the light theme with its preset already applied; only the board accent is added.
 */
export function boardLightTheme(base: AppTheme): AppTheme {
  return {
    ...base,
    board: {
      glow: base.colors.primary,
      goldDim: base.colors.primary,
      deep: base.colors.primaryHover,
      gold: base.colors.accentText,
      medals: { 1: '#e0a100', 2: '#8a94a0', 3: '#b0703a' },
      panels: 'solid',
      blocks: {
        1: { face: '#ffd966', edge: '#e6b422', ink: '#ef8a00' },
        2: { face: '#ebebed', edge: '#b4b6bb', ink: '#6f7580' },
        3: { face: '#ffb89e', edge: '#ee9473', ink: '#e4562a' },
      },
    },
  };
}
