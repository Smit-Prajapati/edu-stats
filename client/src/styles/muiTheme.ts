import { createTheme } from '@mui/material/styles';
import { breakpoints } from './tokens';
import type { AppTheme } from './themes';

export const motionTokens = {
  enterMs: 220,
  exitMs: 160,
  /** Decelerates into place (things arriving). */
  easeOut: 'cubic-bezier(0.2, 0, 0, 1)',
  /** Accelerates away (things leaving). */
  easeIn: 'cubic-bezier(0.4, 0, 1, 1)',
} as const;

/**
 * The one Material UI theme. Our design tokens (colours, spacing, radius, type, shadows) are fed into it,
 * so every MUI component follows the app's look and light/dark mode. The raw tokens stay reachable as
 * `theme.app` for the few things MUI has no slot for (identity colours, shadows, sizes).
 * Never hard-code a colour or size in a component: take it from the theme.
 */
export function createMuiTheme(app: AppTheme) {
  const { colors, radius, typography, spacing } = app;
  const border = (color: string) => ({ borderWidth: 2, borderColor: color });
  const font = typography.fontSize;
  const weight = typography.fontWeight;

  return createTheme({
    app,
    // sx / Stack `spacing={n}` and theme.spacing(n) resolve through our token scale (n = token key).
    spacing: (n: number) => spacing[n as keyof typeof spacing] ?? `${n * 0.25}rem`,
    breakpoints: { values: { xs: 0, sm: breakpoints.sm, md: breakpoints.md, lg: breakpoints.lg, xl: breakpoints.xl } },
    shape: { borderRadius: parseInt(radius.sm, 10) },
    zIndex: { appBar: app.zIndex.topbar, drawer: app.zIndex.overlay, modal: app.zIndex.modal, snackbar: app.zIndex.toast, tooltip: app.zIndex.toast + 100 },
    transitions: {
      duration: { enteringScreen: motionTokens.enterMs, leavingScreen: motionTokens.exitMs },
      easing: { easeOut: motionTokens.easeOut, easeIn: motionTokens.easeIn },
    },
    palette: {
      mode: app.mode,
      primary: { main: colors.primary, dark: colors.primaryHover, light: colors.primarySoft, contrastText: colors.onPrimary },
      secondary: { main: colors.textSecondary },
      error: { main: colors.danger, contrastText: colors.surface },
      success: { main: colors.success },
      warning: { main: colors.warning },
      info: { main: colors.info },
      background: { paper: colors.surface, default: colors.background },
      text: { primary: colors.textPrimary, secondary: colors.textMuted, disabled: colors.textFaint },
      divider: colors.border,
      action: { hover: colors.surfaceSunken, selected: colors.primarySoft, disabledBackground: colors.surfaceSunken },
    },
    typography: {
      fontFamily: typography.fontFamily,
      fontSize: 15,
      // semantic scale used by the common `Text` component
      h1: { fontSize: font.xl, fontWeight: weight.bold, lineHeight: typography.lineHeight.tight, color: colors.textStrong },
      h2: { fontSize: font.lg, fontWeight: weight.semibold, lineHeight: typography.lineHeight.tight, color: colors.textStrong },
      h3: { fontSize: font.md, fontWeight: weight.semibold, lineHeight: typography.lineHeight.normal, color: colors.textStrong },
      body1: { fontSize: font.md, lineHeight: typography.lineHeight.normal },
      body2: { fontSize: font.sm, lineHeight: typography.lineHeight.normal },
      caption: { fontSize: font.xs, lineHeight: typography.lineHeight.normal },
      overline: { fontSize: font.xs, fontWeight: weight.semibold, letterSpacing: '0.04em', lineHeight: typography.lineHeight.normal },
      button: { textTransform: 'none', fontWeight: weight.medium },
    },
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          body: { WebkitFontSmoothing: 'antialiased', backgroundColor: colors.background },
          'a:not([class])': { color: colors.info },
          ':focus-visible': { outline: `2px solid ${colors.focusRing}`, outlineOffset: 2 },
          '@media (prefers-reduced-motion: reduce)': {
            '*, *::before, *::after': { animationDuration: '0.01ms !important', transitionDuration: '0.01ms !important' },
          },
        },
      },
      MuiButtonBase: { defaultProps: { disableRipple: false } },
      MuiButton: {
        defaultProps: { disableElevation: true },
        styleOverrides: {
          root: { borderRadius: radius.sm, padding: '12px 18px', fontSize: '1.02rem', lineHeight: 'normal' },
          sizeSmall: { padding: '8px 16px', fontSize: font.sm },
          outlined: {
            color: colors.textSecondary,
            borderColor: colors.border,
            backgroundColor: colors.surface,
            '&:hover': { backgroundColor: colors.surfaceSunken, borderColor: colors.border },
          },
        },
      },
      MuiIconButton: {
        styleOverrides: {
          root: { color: colors.textSecondary, backgroundColor: colors.surfaceSunken, '&:hover': { backgroundColor: colors.border } },
        },
      },
      MuiOutlinedInput: {
        styleOverrides: {
          root: {
            borderRadius: radius.sm,
            color: colors.textStrong,
            '& .MuiOutlinedInput-notchedOutline': border(colors.border),
            '&:hover .MuiOutlinedInput-notchedOutline': border(colors.borderStrong),
            '&.Mui-focused .MuiOutlinedInput-notchedOutline': border(colors.focusRing),
            '&.Mui-error .MuiOutlinedInput-notchedOutline': border(colors.danger),
          },
        },
      },
      MuiInputLabel: {
        styleOverrides: {
          root: {
            color: colors.textMuted,
            fontWeight: weight.medium,
            '&.Mui-focused': { color: colors.textSecondary },
            '&.Mui-error': { color: colors.danger },
          },
        },
      },
      MuiFormHelperText: { styleOverrides: { root: { marginLeft: 4, fontSize: font.xs } } },
      MuiPaper: {
        styleOverrides: { root: { backgroundImage: 'none', borderRadius: radius.md, boxShadow: app.shadows.raised } },
      },
      MuiDialog: {
        styleOverrides: { paper: { borderRadius: radius.lg }, root: { '& .MuiBackdrop-root': { backgroundColor: colors.overlay } } },
      },
      MuiDialogTitle: { styleOverrides: { root: { padding: spacing[5], paddingBottom: spacing[3] } } },
      MuiDialogContent: {
        styleOverrides: {
          // MUI removes the top padding when a title comes first; floating field labels stick out above the
          // first field and would be cut off by the scroll area, so keep room for them.
          root: { padding: spacing[5], '.MuiDialogTitle-root + &': { paddingTop: spacing[4] } },
        },
      },
      MuiMenu: {
        styleOverrides: { paper: { border: `1px solid ${colors.border}`, marginTop: 4, minWidth: '11rem' } },
      },
      MuiMenuItem: { styleOverrides: { root: { borderRadius: radius.xs, margin: '0 4px', fontSize: font.sm } } },
      MuiAutocomplete: {
        styleOverrides: {
          paper: { border: `1px solid ${colors.border}`, marginTop: 4 },
          option: {
            fontSize: font.md,
            '&.Mui-focused': { backgroundColor: colors.surfaceSunken },
            '&[aria-selected="true"]': { backgroundColor: colors.primarySoft, fontWeight: weight.medium },
          },
          noOptions: { color: colors.textMuted },
        },
      },
      MuiCheckbox: { styleOverrides: { root: { color: colors.borderStrong, '&.Mui-checked': { color: colors.primary } } } },
      MuiChip: { styleOverrides: { root: { fontWeight: weight.medium } } },
      MuiTableCell: {
        styleOverrides: { root: { borderBottomColor: colors.border, fontSize: font.md, padding: `${spacing[3]} ${spacing[4]}` } },
      },
      MuiTablePagination: {
        styleOverrides: { root: { color: colors.textMuted, fontSize: font.sm }, selectLabel: { fontSize: font.sm }, displayedRows: { fontSize: font.sm } },
      },
      MuiAlert: { styleOverrides: { root: { borderRadius: radius.sm, fontSize: font.sm } } },
      MuiSkeleton: { defaultProps: { animation: 'wave' } },
    },
  });
}
