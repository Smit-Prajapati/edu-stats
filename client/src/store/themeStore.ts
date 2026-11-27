import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { DEFAULT_PRESET, PRESETS, type PresetId } from '@/styles/presets';

export type ThemeMode = 'light' | 'dark';

/** The smartboard's look: Obsidian (the dark scoreboard) or Daylight (the app's own light look). */
export type BoardLook = 'dark' | 'light';

interface ThemeState {
  mode: ThemeMode;
  /** The brand colour preset (see `styles/presets.ts`). */
  preset: PresetId;
  /** How this device's smartboard looks (only used on the board screen). */
  boardLook: BoardLook;
  setBoardLook: (look: BoardLook) => void;
  setMode: (mode: ThemeMode) => void;
  setPreset: (preset: PresetId) => void;
  toggle: () => void;
}

/** Light and sky blue by default. The choices are harmless per-device preferences, so this is the one persisted store. */
export const useThemeStore = create<ThemeState>()(
  persist(
    (set) => ({
      mode: 'light',
      preset: DEFAULT_PRESET,
      boardLook: 'dark',
      setBoardLook: (boardLook) => set({ boardLook: boardLook === 'light' ? 'light' : 'dark' }),
      setMode: (mode) => set({ mode }),
      setPreset: (preset) => set({ preset: PRESETS.some((p) => p.id === preset) ? preset : DEFAULT_PRESET }),
      toggle: () => set((s) => ({ mode: s.mode === 'light' ? 'dark' : 'light' })),
    }),
    { name: 'theme-mode' },
  ),
);
