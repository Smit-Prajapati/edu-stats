import { describe, expect, it } from 'vitest';
import { darkTheme, lightTheme } from './themes';
import { DEFAULT_PRESET, PRESETS, rgba, withPreset } from './presets';

describe('presets', () => {
  it('writes tints as plain rgba, which Material UI can read (it cannot read color-mix)', () => {
    expect(rgba('#00a76f', 0.14)).toBe('rgba(0, 167, 111, 0.14)');
  });

  it('never puts color-mix in the colours it changes', () => {
    for (const preset of PRESETS) {
      for (const base of [lightTheme, darkTheme]) {
        const { primary, primaryHover, primarySoft, onPrimary, accentText, focusRing } = withPreset(base, preset.id).colors;
        for (const value of [primary, primaryHover, primarySoft, onPrimary, accentText, focusRing]) expect(value).not.toContain('color-mix');
      }
    }
  });

  it('leaves the base (yellow) theme exactly as it was, and an unknown id falls back to it', () => {
    expect(withPreset(lightTheme, 'yellow')).toBe(lightTheme);
    expect(withPreset(lightTheme, 'nope')).toBe(lightTheme);
  });

  it('starts new visitors on sky blue in light mode', () => {
    expect(DEFAULT_PRESET).toBe('cyan');
    expect(withPreset(lightTheme, DEFAULT_PRESET).colors.primary).toBe('#078dee');
  });

  it('changes the brand colour for another preset in both modes', () => {
    expect(withPreset(lightTheme, 'green').colors.primary).toBe('#00a76f');
    expect(withPreset(darkTheme, 'green').colors.primary).toBe('#00a76f');
  });
});
