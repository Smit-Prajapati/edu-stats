import ListItem from '@mui/material/ListItem';
import ListItemAvatar from '@mui/material/ListItemAvatar';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemText from '@mui/material/ListItemText';
import MuiList from '@mui/material/List';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { styled } from '@/styles/styled';
import { Skeleton } from '../Skeleton/Skeleton';

interface RowProps {
  /** Makes the whole row a link. */
  to?: string;
  leading?: ReactNode;
  title: string;
  subtitle?: string;
  trailing?: ReactNode;
}

/** A short vertical list (dialogs, side panels). Long or dense data belongs in a DataTable. */
export function List({ children, busy }: { children: ReactNode; busy?: boolean }) {
  return (
    <MuiList disablePadding aria-busy={busy}>
      {children}
    </MuiList>
  );
}

const Item = styled(ListItem)(({ theme }) => ({
  gap: theme.spacing(3),
  borderTop: `1px solid ${theme.app.colors.border}`,
  '&:first-of-type': { borderTop: 0 },
}));

const Text = styled(ListItemText)({ margin: 0, minWidth: 0 });

const Avatar = styled(ListItemAvatar)({ minWidth: 0 });

export function ListRow({ to, leading, title, subtitle, trailing }: RowProps) {
  const content = (
    <>
      {leading && <Avatar>{leading}</Avatar>}
      <Text
        primary={title}
        secondary={subtitle}
        slotProps={{ primary: { noWrap: true, fontWeight: 500 }, secondary: { noWrap: true } }}
      />
      {trailing}
    </>
  );
  return to ? (
    <Item disablePadding>
      <ListItemButton component={Link} to={to}>
        {content}
      </ListItemButton>
    </Item>
  ) : (
    <Item>{content}</Item>
  );
}

/** Skeleton rows that mimic ListRow while data loads. */
export function ListSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <List busy>
      {Array.from({ length: rows }, (_, i) => (
        <Item key={i}>
          <Skeleton width="2.5rem" height="2.5rem" round />
          <Skeleton width="45%" height="1rem" />
        </Item>
      ))}
    </List>
  );
}
