import type { AppTheme } from './themes';

declare module '@mui/material/styles' {
  interface Theme {
    /** The app's raw design tokens (identity colours, shadows, sizes...). Prefer MUI theme slots when one exists. */
    app: AppTheme;
  }
  interface ThemeOptions {
    app?: AppTheme;
  }
}
