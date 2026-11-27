import AppBar from '@mui/material/AppBar';
import Box from '@mui/material/Box';
import Drawer from '@mui/material/Drawer';
import MuiIconButton from '@mui/material/IconButton';
import Toolbar from '@mui/material/Toolbar';
import { useTheme } from '@mui/material/styles';
import useMediaQuery from '@mui/material/useMediaQuery';
import { ChevronLeft, Menu, Settings } from 'lucide-react';
import { useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { ProfileMenu } from '@/components/account/ProfileMenu';
import { SettingsDrawer } from '@/components/account/SettingsDrawer';
import { Logo, PageTransition, Text } from '@/components/common';
import { appConfig } from '@/config/appConfig';
import { useAuthStore } from '@/store/authStore';
import { useLayoutStore } from '@/store/layoutStore';
import { alpha, styled, transient } from '@/styles/styled';
import { ROLE_LABELS } from '@/utils/roleLabels';
import { getNavigationForRole } from '../navigation';
import { SideNav } from './SideNav';

/*
 * The signed-in layout. With a menu on a wide screen: a fixed sidebar down the left edge (logo, links in groups,
 * profile at the bottom) and, to its right, a top bar stuck to the top and the page. On a phone the menu is a drawer
 * opened from the top bar. Roles without a menu (a smartboard has its own screen) get just the top bar.
 */

const Shell = styled(Box)({ minHeight: '100vh', display: 'flex' });

/** Everything to the right of the sidebar (or the whole width when there is no sidebar). */
const Main = styled(Box, { shouldForwardProp: transient })<{ $inset: string | null }>(({ theme, $inset }) => ({
  flex: 1,
  minWidth: 0,
  display: 'flex',
  flexDirection: 'column',
  ...($inset && { marginLeft: $inset }),
  transition: `margin-left ${theme.app.transitions.base}`,
}));

/* ── Sidebar ────────────────────────────────────────────────────────────── */
const Sidebar = styled(Box, { shouldForwardProp: transient })<{ $width: string }>(({ theme, $width }) => ({
  position: 'fixed',
  top: 0,
  bottom: 0,
  left: 0,
  // Above the top bar, so the collapse arrow on the sidebar's edge is not cut off by it.
  zIndex: theme.zIndex.appBar + 1,
  width: $width,
  transition: `width ${theme.app.transitions.base}`,
  boxSizing: 'border-box',
  backgroundColor: theme.app.colors.surfaceAlt,
  borderRight: `1px solid ${theme.app.colors.border}`,
}));

/** The small round arrow on the sidebar's right edge that collapses it to icons and opens it again. */
const CollapseButton = styled(MuiIconButton)(({ theme }) => ({
  position: 'absolute',
  top: '1.25rem',
  right: 0,
  transform: 'translateX(50%)',
  width: '1.5rem',
  height: '1.5rem',
  padding: 0,
  zIndex: 1,
  color: theme.app.colors.textSecondary,
  backgroundColor: theme.app.colors.background,
  border: `1px solid ${theme.app.colors.border}`,
  '&:hover': { backgroundColor: theme.app.colors.surfaceSunken },
}));

/* ── Top bar: transparent, stuck to the top, no border ──────────────────── */
const TopBar = styled(AppBar)(({ theme }) => ({
  backgroundColor: alpha(theme.app.colors.background, 0.85),
  backdropFilter: 'blur(8px)',
  WebkitBackdropFilter: 'blur(8px)',
  backgroundImage: 'none',
  boxShadow: 'none',
  color: theme.app.colors.textPrimary,
  padding: `0 ${theme.app.spacing[5]}`,
}));

const Bar = styled(Toolbar)(({ theme }) => ({
  gap: theme.app.spacing[2],
  minHeight: theme.app.sizes.topbarHeight,
  [theme.breakpoints.up('sm')]: { minHeight: theme.app.sizes.topbarHeight },
}));

const Spacer = styled(Box)({ flex: 1, minWidth: 0 });

/** Whose school this is and who is signed in, at the left of the top bar. */
const Who = styled(Box)({ display: 'flex', flexDirection: 'column', minWidth: 0 });

/** The school's name with the academic year beside it. */
const NameRow = styled(Box)(({ theme }) => ({ display: 'flex', alignItems: 'center', gap: theme.app.spacing[2], minWidth: 0 }));

const IconButton = styled(MuiIconButton)(({ theme }) => ({
  width: '2.5rem',
  height: '2.5rem',
  color: theme.app.colors.textSecondary,
  '&:hover': { backgroundColor: theme.app.colors.surfaceSunken },
}));

/* ── Page ───────────────────────────────────────────────────────────────── */
const Body = styled(Box, { shouldForwardProp: transient })<{ $beside: boolean }>(({ theme, $beside }) => ({
  flex: 1,
  display: 'flex',
  justifyContent: 'center',
  // More room on the left when the sidebar is right beside the page.
  padding: `${theme.app.spacing[2]} ${theme.app.spacing[5]} ${theme.app.spacing[8]} ${$beside ? theme.app.spacing[10] : theme.app.spacing[5]}`,
  [theme.breakpoints.down('md')]: { padding: `${theme.app.spacing[2]} ${theme.app.spacing[4]} ${theme.app.spacing[8]}` },
}));

const Content = styled(Box)(({ theme }) => ({
  width: '100%',
  minWidth: 0,
  maxWidth: theme.app.sizes.contentMaxWidth,
}));

/* ── Menu drawer (phone) ────────────────────────────────────────────────── */
const MenuDrawer = styled(Drawer)(({ theme }) => ({
  '& .MuiDrawer-paper': {
    width: `min(${theme.app.sizes.sidebarWidth}, 85vw)`,
    backgroundColor: theme.app.colors.surfaceAlt,
    backgroundImage: 'none',
    border: 0,
    borderRadius: 0,
    boxShadow: 'none',
  },
}));

export function DashboardLayout() {
  const user = useAuthStore((s) => s.user);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const theme = useTheme();
  const desktop = useMediaQuery(theme.breakpoints.up('md'));
  const [menuOpen, setMenuOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const collapsed = useLayoutStore((s) => s.sidebarCollapsed);
  const toggleSidebar = useLayoutStore((s) => s.toggleSidebar);
  const items = user ? getNavigationForRole(user.role, user.permissions) : [];
  const showNav = items.length > 1;
  const sidebar = showNav && desktop;
  const sidebarWidth = collapsed ? theme.app.sizes.sidebarCollapsedWidth : theme.app.sizes.sidebarWidth;

  const isActive = (to: string) => (to === '/' ? pathname === '/' : pathname === to || pathname.startsWith(`${to}/`));
  const mainLandmark = { component: 'main' } as object;

  return (
    <Shell>
      {sidebar && (
        <Sidebar $width={sidebarWidth}>
          <CollapseButton
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-expanded={!collapsed}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            onClick={toggleSidebar}
          >
            <ChevronLeft size={16} style={{ transform: collapsed ? 'rotate(180deg)' : undefined, transition: 'transform 200ms ease' }} />
          </CollapseButton>
          <SideNav items={items} isActive={isActive} go={navigate} collapsed={collapsed} />
        </Sidebar>
      )}

      <Main $inset={sidebar ? sidebarWidth : null}>
        <TopBar position="sticky" elevation={0}>
          <Bar disableGutters>
            {showNav && !desktop && (
              <IconButton aria-label="Open menu" aria-haspopup="dialog" title="Menu" onClick={() => setMenuOpen(true)}>
                <Menu size={22} />
              </IconButton>
            )}
            {/* With the sidebar the logo is up there; everywhere else it is here. */}
            {!sidebar && <Logo size="1.9rem" />}
            {user && (
              <Who>
                <NameRow>
                  <Text variant="small" weight="semibold" tone="strong" truncate>
                    {user.schoolName ?? appConfig.name}
                  </Text>
                  {user.academicYear && (
                    <Text variant="caption" tone="muted" component="span">
                      {user.academicYear}
                    </Text>
                  )}
                </NameRow>
                <Text variant="caption" tone="muted" truncate>
                  {ROLE_LABELS[user.role]}
                </Text>
              </Who>
            )}
            <Spacer />
            <IconButton aria-label="Settings" title="Settings" onClick={() => setSettingsOpen(true)}>
              <Settings size={22} />
            </IconButton>
            {/* With a menu, the profile lives at the bottom of the sidebar / phone menu; without one it is up here. */}
            {user && !showNav && <ProfileMenu variant="capsule" />}
          </Bar>
        </TopBar>

        <Body $beside={sidebar}>
          <Content {...mainLandmark}>
            <PageTransition transitionKey={pathname}>
              <Outlet />
            </PageTransition>
          </Content>
        </Body>
      </Main>

      {showNav && !desktop && (
        <MenuDrawer anchor="left" open={menuOpen} onClose={() => setMenuOpen(false)}>
          <SideNav items={items} isActive={isActive} go={navigate} after={() => setMenuOpen(false)} bordered={false} />
        </MenuDrawer>
      )}
      <SettingsDrawer open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </Shell>
  );
}
