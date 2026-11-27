import CssBaseline from '@mui/material/CssBaseline';
import { ThemeProvider } from '@mui/material/styles';
import { QueryClientProvider } from '@tanstack/react-query';
import { useMemo, type ReactNode } from 'react';
import { ToastViewport } from '@/components/common';
import { queryClient } from '@/services/api/queryClient';
import { useThemeStore } from '@/store/themeStore';
import { useFavicon } from '@/hooks/useFavicon';
import { createMuiTheme } from '@/styles/muiTheme';
import { withPreset } from '@/styles/presets';
import { darkTheme, lightTheme } from '@/styles/themes';

export function AppProviders({ children }: { children: ReactNode }) {
  const mode = useThemeStore((s) => s.mode);
  const preset = useThemeStore((s) => s.preset);
  const theme = useMemo(() => createMuiTheme(withPreset(mode === 'dark' ? darkTheme : lightTheme, preset)), [mode, preset]);
  useFavicon(theme.app.colors.primary);
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        {children}
        <ToastViewport />
      </ThemeProvider>
    </QueryClientProvider>
  );
}
