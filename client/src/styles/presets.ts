import type { AppTheme } from './themes';

/**
 * Colour presets chosen in Settings. A preset only changes the brand colour (buttons, selected menu entry, links and
 * focus ring); light and dark mode, greys and status colours stay as they are. The base themes are written in yellow
 * (`BASE_PRESET`); sky blue (cyan) is what a new visitor starts with (`DEFAULT_PRESET`).
 */
export interface Preset {
  id: string;
  label: string;
  /** The main colour, shown in the picker. */
  base: string;
  /** Hover and pressed state; also the text colour on a light background. */
  strong: string;
  /** Text drawn on top of `base`. */
  ink: string;
}

export const PRESETS = [
  { id: 'yellow', label: 'Yellow', base: '#fcd64d', strong: '#f2b705', ink: '#1c1707' },
  { id: 'green', label: 'Green', base: '#00a76f', strong: '#007867', ink: '#ffffff' },
  { id: 'cyan', label: 'Cyan', base: '#078dee', strong: '#0351ab', ink: '#ffffff' },
  { id: 'purple', label: 'Purple', base: '#7635dc', strong: '#431a9e', ink: '#ffffff' },
  { id: 'blue', label: 'Blue', base: '#2065d1', strong: '#103996', ink: '#ffffff' },
  { id: 'red', label: 'Red', base: '#ff3030', strong: '#b71833', ink: '#ffffff' },
] as const satisfies readonly Preset[];

export type PresetId = (typeof PRESETS)[number]['id'];
/** The colour the base light and dark themes are already written in. */
const BASE_PRESET: PresetId = 'yellow';
/** What a new visitor starts with: sky blue. A saved choice in Settings wins. */
export const DEFAULT_PRESET: PresetId = 'cyan';

export const presetById = (id: string): Preset => PRESETS.find((p) => p.id === id) ?? PRESETS[0];

/** "#rrggbb" as an `rgba()` colour. Material UI cannot read `color-mix()`, so tints are written as plain rgba. */
export function rgba(hex: string, alpha: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

/** The same theme with the preset's brand colour in place of the default. The base (yellow) preset changes nothing. */
export function withPreset(theme: AppTheme, id: string): AppTheme {
  const preset = presetById(id);
  if (preset.id === BASE_PRESET) return theme;
  const dark = theme.mode === 'dark';
  return {
    ...theme,
    colors: {
      ...theme.colors,
      primary: preset.base,
      primaryHover: preset.strong,
      primarySoft: rgba(preset.base, dark ? 0.22 : 0.14),
      onPrimary: preset.ink,
      accentText: dark ? preset.base : preset.strong,
      focusRing: dark ? preset.base : preset.strong,
    },
  };
}
