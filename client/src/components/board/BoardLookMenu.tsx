import ListItemIcon from '@mui/material/ListItemIcon';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import { Check, Palette } from 'lucide-react';
import { useState, type MouseEvent } from 'react';
import { IconButton } from '@/components/common';
import { useThemeStore, type BoardLook } from '@/store/themeStore';

const LOOKS: { id: BoardLook; label: string }[] = [
  { id: 'dark', label: 'Obsidian (dark)' },
  { id: 'light', label: 'Daylight (light)' },
];

/** The board's theme button: opens a small menu above it to switch between Obsidian (dark) and Daylight (light). */
export function BoardLookMenu() {
  const look = useThemeStore((s) => s.boardLook);
  const setLook = useThemeStore((s) => s.setBoardLook);
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const close = () => setAnchor(null);

  return (
    <>
      <IconButton aria-label="Theme" aria-haspopup="menu" aria-expanded={anchor !== null} title="Theme" onClick={(e: MouseEvent<HTMLElement>) => setAnchor(e.currentTarget)}>
        <Palette />
      </IconButton>
      <Menu
        anchorEl={anchor}
        open={anchor !== null}
        onClose={close}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
        transformOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        {LOOKS.map((option) => (
          <MenuItem
            key={option.id}
            selected={option.id === look}
            onClick={() => {
              setLook(option.id);
              close();
            }}
          >
            <ListItemIcon>{option.id === look && <Check size={16} />}</ListItemIcon>
            {option.label}
          </MenuItem>
        ))}
      </Menu>
    </>
  );
}
