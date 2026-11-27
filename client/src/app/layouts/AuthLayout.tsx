import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { BarChart3, Medal, Tv } from 'lucide-react';
import { Outlet, useLocation } from 'react-router-dom';
import { Logo, Row, Stack, Text } from '@/components/common';
import { appConfig } from '@/config/appConfig';
import { styled, transient } from '@/styles/styled';

/**
 * No card: the form sits straight on the page, under the product name and tagline. Desktop (lg+): a brand panel on the
 * left (big logo, tagline, highlights), the form on the right. Wide pages (registration) skip the panel.
 */
const Page = styled(Box, { shouldForwardProp: transient })<{ $wide: boolean }>(({ theme, $wide }) => ({
  minHeight: '100vh',
  display: 'grid',
  gridTemplateColumns: '1fr',
  [theme.breakpoints.up('lg')]: {
    gridTemplateColumns: $wide ? '1fr' : 'minmax(0, 1.1fr) minmax(0, 1fr)',
  },
}));

const Panel = styled(Box)(({ theme }) => ({
  display: 'none',
  flexDirection: 'column',
  justifyContent: 'center',
  gap: theme.app.spacing[8],
  padding: theme.app.spacing[16],
  backgroundColor: theme.app.colors.primary,
  color: theme.app.colors.onPrimary,
  [theme.breakpoints.up('lg')]: { display: 'flex' },
}));

const PanelTitle = styled(Typography)(({ theme }) => ({
  maxWidth: '28rem',
  color: 'inherit',
  fontSize: theme.app.typography.fontSize['3xl'],
  fontWeight: theme.app.typography.fontWeight.bold,
  lineHeight: theme.app.typography.lineHeight.tight,
}));

const PointIcon = styled(Box)(({ theme }) => ({
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: '2.5rem',
  height: '2.5rem',
  backgroundColor: 'rgba(255, 255, 255, 0.55)',
  borderRadius: theme.app.radius.full,
}));

const Main = styled(Box)(({ theme }) => ({
  display: 'grid',
  placeItems: 'center',
  padding: theme.app.spacing[4],
}));

const Form = styled(Box, { shouldForwardProp: transient })<{ $wide: boolean }>(({ theme, $wide }) => ({
  width: '100%',
  maxWidth: $wide ? '54rem' : '28rem',
  padding: `${theme.app.spacing[6]} 0`,
}));

const highlights = [
  { icon: BarChart3, text: 'Track every test and see progress at a glance' },
  { icon: Medal, text: 'Motivate students with points, badges and leaderboards' },
  { icon: Tv, text: 'Celebrate top performers on the classroom smartboard' },
];

export function AuthLayout() {
  const wide = useLocation().pathname === '/register';
  const asideProps = { component: 'aside', 'aria-hidden': true } as object;
  const mainProps = { component: 'main' } as object;
  return (
    <Page $wide={wide}>
      {!wide && (
        <Panel {...asideProps}>
          <Logo size="10rem" inherit />
          <PanelTitle variant="h2">{appConfig.tagline}</PanelTitle>
          <Stack gap={4}>
            {highlights.map(({ icon: Icon, text }) => (
              <Row key={text}>
                <PointIcon>
                  <Icon size={20} />
                </PointIcon>
                <Text tone="inherit" weight="medium">
                  {text}
                </Text>
              </Row>
            ))}
          </Stack>
        </Panel>
      )}
      <Main {...mainProps}>
        <Form $wide={wide}>
          <Stack gap={6}>
            <Row>
              <Logo size="2.75rem" />
              <Stack gap={0}>
                <Text variant="title" component="p">
                  {appConfig.name}
                </Text>
                <Text variant="caption" tone="muted">
                  {appConfig.tagline}
                </Text>
              </Stack>
            </Row>
            <Outlet />
          </Stack>
        </Form>
      </Main>
    </Page>
  );
}
