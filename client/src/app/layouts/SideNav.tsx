import Box from '@mui/material/Box';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Tooltip from '@mui/material/Tooltip';
import { Fragment } from 'react';
import { ProfileMenu } from '@/components/account/ProfileMenu';
import { Logo, Text } from '@/components/common';
import { appConfig } from '@/config/appConfig';
import { useNavBadges } from '@/hooks/useNavBadges';
import { styled, transient } from '@/styles/styled';
import { palette } from '@/styles/tokens';
import type { NavItem } from '../navigation';

/*
 * The menu itself, used in the fixed sidebar (desktop) and in the drawer (phone): the logo on top, the links in small
 * groups in the middle (they scroll when there are many), and the profile pinned to the bottom.
 */

const Root = styled(Box)({ height: '100%', display: 'flex', flexDirection: 'column', minHeight: 0 });

const Header = styled(Box, { shouldForwardProp: transient })<{ $collapsed: boolean }>(({ theme, $collapsed }) => ({
  flexShrink: 0,
  display: 'flex',
  alignItems: 'center',
  justifyContent: $collapsed ? 'center' : 'flex-start',
  gap: theme.app.spacing[3],
  height: theme.app.sizes.topbarHeight,
  padding: $collapsed ? 0 : `0 ${theme.app.spacing[5]}`,
}));

const Links = styled(List, { shouldForwardProp: transient })<{ $collapsed: boolean }>(({ theme, $collapsed }) => ({
  flex: 1,
  minHeight: 0,
  overflowY: 'auto',
  overflowX: 'hidden',
  padding: `${$collapsed ? theme.app.spacing[2] : 0} ${$collapsed ? theme.app.spacing[3] : theme.app.spacing[4]} ${theme.app.spacing[4]}`,
}));

/** The small uppercase heading above a group of links. */
const GroupLabel = styled(Box)(({ theme }) => ({
  padding: `${theme.app.spacing[5]} ${theme.app.spacing[3]} ${theme.app.spacing[2]}`,
  color: theme.app.colors.textMuted,
  fontSize: '0.6875rem',
  fontWeight: theme.app.typography.fontWeight.semibold,
  letterSpacing: '0.04em',
  textTransform: 'uppercase',
}));

const Link = styled(ListItemButton, { shouldForwardProp: transient })<{ $collapsed: boolean }>(({ theme, $collapsed }) => ({
  position: 'relative',
  minHeight: '2.75rem',
  justifyContent: $collapsed ? 'center' : 'flex-start',
  gap: theme.app.spacing[3],
  marginBottom: theme.app.spacing[1],
  padding: `${theme.app.spacing[2]} ${theme.app.spacing[3]}`,
  borderRadius: theme.app.radius.sm,
  color: theme.app.colors.textSecondary,
  fontSize: theme.app.typography.fontSize.sm,
  fontWeight: theme.app.typography.fontWeight.medium,
  '& .MuiListItemIcon-root': { minWidth: 0, color: 'inherit' },
  '& .MuiListItemText-primary': { fontSize: 'inherit', fontWeight: 'inherit' },
  // The selected entry is a soft wash of the brand colour with the brand colour on the text, not a solid block.
  '&.Mui-selected, &.Mui-selected:hover': {
    backgroundColor: theme.app.colors.primarySoft,
    color: theme.app.colors.accentText,
    fontWeight: theme.app.typography.fontWeight.semibold,
  },
}));

/** The number of things waiting behind an entry (a small dot on the icon when the sidebar is collapsed). */
const Count = styled('span', { shouldForwardProp: transient })<{ $dot: boolean }>(({ theme, $dot }) => ({
  ...($dot
    ? { position: 'absolute', top: '0.25rem', right: '0.4rem', minWidth: '0.6rem', height: '0.6rem', padding: 0, fontSize: 0 }
    : { marginLeft: 'auto' }),
  minWidth: '1.4rem',
  height: '1.4rem',
  padding: '0 0.4rem',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  borderRadius: theme.app.radius.sm,
  backgroundColor: theme.app.colors.danger,
  color: palette.white,
  fontSize: theme.app.typography.fontSize.xs,
  fontWeight: theme.app.typography.fontWeight.semibold,
  lineHeight: 1,
}));

const Footer = styled(Box, { shouldForwardProp: transient })<{ $bordered: boolean }>(({ theme, $bordered }) => ({
  flexShrink: 0,
  padding: theme.app.spacing[3],
  ...($bordered && { borderTop: `1px solid ${theme.app.colors.border}` }),
}));

const asLink = (to: string) => ({ component: 'a', href: to }) as object;
const asNav = { component: 'nav', 'aria-label': 'Main navigation' } as object;

interface SideNavProps {
  items: NavItem[];
  isActive: (to: string) => boolean;
  go: (to: string) => void;
  /** Runs once a link was followed or the profile menu was used (the phone drawer closes itself with it). */
  after?: () => void;
  /** Icons only; each entry shows its name as a tooltip. */
  collapsed?: boolean;
  /** A line above the profile. The phone drawer leaves it out. */
  bordered?: boolean;
}

export function SideNav({ items, isActive, go, after, collapsed = false, bordered = true }: SideNavProps) {
  const badges = useNavBadges();
  let lastGroup: string | undefined;

  return (
    <Root>
      <Header $collapsed={collapsed}>
        <Logo size="2rem" />
        {!collapsed && (
          <Text variant="heading" weight="semibold">
            {appConfig.name}
          </Text>
        )}
      </Header>
      <Links $collapsed={collapsed} {...asNav}>
        {items.map(({ label, to, icon: Icon, group }) => {
          const heading = group && group !== lastGroup ? group : null;
          if (group) lastGroup = group;
          const count = badges[to];
          return (
            <Fragment key={to}>
              {heading && !collapsed && <GroupLabel>{heading}</GroupLabel>}
              <Tooltip title={collapsed ? label : ''} placement="right" arrow disableInteractive>
                <Link
                  $collapsed={collapsed}
                  aria-label={collapsed ? label : undefined}
                  selected={isActive(to)}
                  {...asLink(to)}
                  onClick={(e) => {
                    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                    e.preventDefault();
                    go(to);
                    after?.();
                  }}
                >
                  <ListItemIcon>
                    <Icon size={22} aria-hidden />
                  </ListItemIcon>
                  {!collapsed && <ListItemText primary={label} />}
                  {count ? (
                    <Count $dot={collapsed} aria-label={`${count} waiting`}>
                      {count > 99 ? '99+' : count}
                    </Count>
                  ) : null}
                </Link>
              </Tooltip>
            </Fragment>
          );
        })}
      </Links>
      <Footer $bordered={bordered}>
        <ProfileMenu variant="sidebar" compact={collapsed} onNavigate={after} />
      </Footer>
    </Root>
  );
}
