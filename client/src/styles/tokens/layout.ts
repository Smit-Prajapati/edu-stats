export const zIndex = { base: 0, topbar: 20, bottomNav: 20, overlay: 1000, modal: 1100, toast: 1200 } as const;

export const transitions = {
  fast: '120ms ease',
  base: '200ms ease',
  slow: '320ms ease',
} as const;

/** Fixed component dimensions. */
export const sizes = {
  controlHeight: '2.75rem',
  topbarHeight: '64px',
  sidebarWidth: '18.75rem',
  /** The sidebar when collapsed to icons only. */
  sidebarCollapsedWidth: '5.5rem',
  bottomNavHeight: '4.25rem',
  contentMaxWidth: '100rem',
  modalWidth: '30rem',
} as const;
