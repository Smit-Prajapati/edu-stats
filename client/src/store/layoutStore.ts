import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface LayoutState {
  /** The sidebar shows only icons (names appear as tooltips). A per-device preference. */
  sidebarCollapsed: boolean;
  toggleSidebar: () => void;
}

export const useLayoutStore = create<LayoutState>()(
  persist(
    (set) => ({
      sidebarCollapsed: false,
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
    }),
    { name: 'layout' },
  ),
);
