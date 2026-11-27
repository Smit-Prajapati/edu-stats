import InputAdornment from '@mui/material/InputAdornment';
import TextField from '@mui/material/TextField';
import { Search } from 'lucide-react';
import type { ChangeEventHandler } from 'react';
import { styled } from '@/styles/styled';

interface SearchInputProps {
  /** Accessible name (the visible text is the placeholder). */
  'aria-label': string;
  placeholder?: string;
  value: string;
  onChange: ChangeEventHandler<HTMLInputElement | HTMLTextAreaElement>;
}

const Pill = styled(TextField)(({ theme }) => ({
  '& .MuiOutlinedInput-root': {
    borderRadius: theme.app.radius.pill,
    backgroundColor: theme.app.colors.surfaceSunken,
    paddingLeft: theme.spacing(4),
  },
  '& .MuiOutlinedInput-notchedOutline': { borderColor: 'transparent' },
  '& .MuiInputAdornment-root': { color: theme.app.colors.textMuted },
}));

/** Rounded search box used above lists and tables. */
export function SearchInput({ 'aria-label': ariaLabel, placeholder, value, onChange }: SearchInputProps) {
  return (
    <Pill
      type="search"
      fullWidth
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      slotProps={{
        htmlInput: { 'aria-label': ariaLabel },
        input: {
          startAdornment: (
            <InputAdornment position="start">
              <Search size={18} aria-hidden />
            </InputAdornment>
          ),
        },
      }}
    />
  );
}
