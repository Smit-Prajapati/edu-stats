import ListItemIcon from '@mui/material/ListItemIcon';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import { MoreHorizontal } from 'lucide-react';
import { useState, type MouseEvent, type ReactNode } from 'react';
import { styled, transient } from '@/styles/styled';
import { IconButton } from '../Button/Button';

export interface RowMenuItem {
  label: string;
  icon?: ReactNode;
  danger?: boolean;
  onSelect: () => void;
}

interface Props {
  /** Describes the row, e.g. "Actions for Rahul Verma". */
  label: string;
  items: RowMenuItem[];
}

const Item = styled(MenuItem, { shouldForwardProp: transient })<{ $danger?: boolean }>(({ theme, $danger }) => ({
  color: $danger ? theme.app.colors.danger : theme.app.colors.textPrimary,
  '& .MuiListItemIcon-root': { color: 'inherit', minWidth: 28 },
}));

/** "⋯" button that opens a small action menu (Material UI Menu). It animates and positions itself. */
export function RowMenu({ label, items }: Props) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const open = (e: MouseEvent<HTMLElement>) => setAnchor(e.currentTarget);
  const close = () => setAnchor(null);

  return (
    <>
      <IconButton aria-label={label} aria-haspopup="menu" aria-expanded={anchor !== null} title="Actions" onClick={open}>
        <MoreHorizontal size={18} />
      </IconButton>
      <Menu
        anchorEl={anchor}
        open={anchor !== null}
        onClose={close}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        {items.map((item) => (
          <Item
            key={item.label}
            $danger={item.danger}
            onClick={() => {
              close();
              item.onSelect();
            }}
          >
            {item.icon && <ListItemIcon>{item.icon}</ListItemIcon>}
            {item.label}
          </Item>
        ))}
      </Menu>
    </>
  );
}
