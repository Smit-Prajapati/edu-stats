import Badge from '@mui/material/Badge';
import Box from '@mui/material/Box';
import Checkbox from '@mui/material/Checkbox';
import FormControlLabel from '@mui/material/FormControlLabel';
import FormGroup from '@mui/material/FormGroup';
import MuiIconButton from '@mui/material/IconButton';
import Popover from '@mui/material/Popover';
import { ListFilter } from 'lucide-react';
import { useId, useState, type MouseEvent } from 'react';
import { styled } from '@/styles/styled';
import { Button } from '../Button/Button';
import { Row, Stack } from '../Layout/Layout';
import { Text } from '../Text/Text';

export interface FilterOption {
  value: string;
  label: string;
}

interface CheckboxFilterProps {
  /** What is being filtered, e.g. "Status". Used for the heading and the button's accessible name. */
  label: string;
  options: FilterOption[];
  /** The applied ticks. Empty means "no filter" (show all). */
  selected: string[];
  /** Called only when the user presses Apply. */
  onApply: (selected: string[]) => void;
  /** "Clear filter": untick everything and show all, right away. */
  onClear: () => void;
}

const Trigger = styled(MuiIconButton)(({ theme }) => ({
  width: 28,
  height: 28,
  flexShrink: 0,
  backgroundColor: 'transparent',
  color: theme.app.colors.textMuted,
  '&:hover': { backgroundColor: theme.app.colors.surfaceSunken },
}));

const Body = styled(Box)(({ theme }) => ({ padding: theme.spacing(4), minWidth: '13rem' }));

/**
 * Column filter: an always-visible filter icon (with a small dot while a filter is applied) that opens a
 * checklist. Nothing is ticked by default, and nothing ticked means "show all". Ticks are only a draft until
 * Apply is pressed; closing the popover discards them. Ticking everything counts as no filter, and applying a
 * selection that changes nothing just closes the popover. "Clear filter" is available whenever a box is ticked.
 */
export function CheckboxFilter({ label, options, selected, onApply, onClear }: CheckboxFilterProps) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [draft, setDraft] = useState<string[]>(selected);
  const headingId = useId();
  const filtered = selected.length > 0;
  const close = () => setAnchor(null);

  const open = (e: MouseEvent<HTMLElement>) => {
    setDraft(selected); // always start from what is applied
    setAnchor(e.currentTarget);
  };
  const toggle = (value: string, checked: boolean) =>
    setDraft((d) => (checked ? [...d, value] : d.filter((v) => v !== value)));

  return (
    <>
      <Badge variant="dot" color="primary" overlap="circular" invisible={!filtered}>
        <Trigger
          size="small"
          aria-label={filtered ? `Filter ${label} (filter on)` : `Filter ${label}`}
          aria-haspopup="dialog"
          title={`Filter ${label}`}
          onClick={open}
        >
          <ListFilter size={15} />
        </Trigger>
      </Badge>
      <Popover
        open={anchor !== null}
        anchorEl={anchor}
        onClose={close}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        transformOrigin={{ vertical: 'top', horizontal: 'left' }}
        slotProps={{ paper: { 'aria-labelledby': headingId, role: 'dialog' } }}
      >
        <Body>
          <Stack gap={2}>
            <Text variant="overline" tone="muted" id={headingId}>
              {label}
            </Text>
            <FormGroup>
              {options.length === 0 ? (
                <Text variant="small" tone="muted">
                  Nothing to filter yet.
                </Text>
              ) : (
                options.map((o) => (
                  <FormControlLabel
                    key={o.value}
                    label={o.label}
                    control={<Checkbox size="small" checked={draft.includes(o.value)} onChange={(_, checked) => toggle(o.value, checked)} />}
                  />
                ))
              )}
            </FormGroup>
            <Row justify="between">
              <Button
                size="sm"
                variant="ghost"
                disabled={draft.length === 0}
                onClick={() => {
                  onClear();
                  close();
                }}
              >
                Clear filter
              </Button>
              <Button
                size="sm"
                onClick={() => {
                  onApply(draft);
                  close();
                }}
              >
                Apply
              </Button>
            </Row>
          </Stack>
        </Body>
      </Popover>
    </>
  );
}
