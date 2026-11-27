import Chip from '@mui/material/Chip';
import MuiStack from '@mui/material/Stack';
import { styled } from '@/styles/styled';

export interface ChipTab {
  id: string;
  label: string;
}

interface ChipTabsProps {
  tabs: ChipTab[];
  activeId: string;
  onChange: (id: string) => void;
  'aria-label': string;
}

const Bar = styled(MuiStack)({
  overflowX: 'auto',
  padding: '4px 2px',
  scrollbarWidth: 'none',
  '&::-webkit-scrollbar': { display: 'none' },
});

const Tab = styled(Chip)(({ theme }) => ({
  height: '2.375rem',
  padding: '0 6px',
  borderRadius: theme.app.radius.xl,
  borderWidth: 2,
  fontSize: '0.9rem',
}));

/** Horizontally scrolling pill tabs (filters, categories). */
export function ChipTabs({ tabs, activeId, onChange, 'aria-label': ariaLabel }: ChipTabsProps) {
  return (
    <Bar direction="row" spacing={2} role="tablist" aria-label={ariaLabel}>
      {tabs.map((tab) => {
        const active = tab.id === activeId;
        return (
          <Tab
            key={tab.id}
            label={tab.label}
            role="tab"
            aria-selected={active}
            clickable
            color={active ? 'primary' : 'default'}
            variant={active ? 'filled' : 'outlined'}
            onClick={() => onChange(tab.id)}
          />
        );
      })}
    </Bar>
  );
}
