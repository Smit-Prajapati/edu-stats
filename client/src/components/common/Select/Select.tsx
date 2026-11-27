import Autocomplete from '@mui/material/Autocomplete';
import Box from '@mui/material/Box';
import Grow from '@mui/material/Grow';
import Popper, { type PopperProps } from '@mui/material/Popper';
import TextField from '@mui/material/TextField';
import type { ReactNode } from 'react';
import { useController, type Control, type FieldPath, type FieldValues } from 'react-hook-form';

export interface SelectOption {
  value: string;
  label: string;
}

interface SelectProps {
  label: string;
  options: SelectOption[];
  /** The selected option's value, or '' for nothing. */
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  name?: string;
  error?: string;
  hint?: string;
  disabled?: boolean;
  /** Shown when the search matches nothing. */
  noOptionsText?: string;
}

/** Dropdown panel that grows and fades instead of popping. */
export function AnimatedPopper({ children, ...rest }: PopperProps) {
  return (
    <Popper {...rest} transition>
      {({ TransitionProps }) => (
        <Grow {...TransitionProps}>
          <Box>{children as ReactNode}</Box>
        </Grow>
      )}
    </Popper>
  );
}

/**
 * Searchable dropdown (Material UI Autocomplete): type to filter, pick with mouse or keyboard.
 * Controlled by value/onChange so it works the same with React Hook Form (`FormSelect`) and with plain state.
 */
export function Select({ label, options, value, onChange, onBlur, name, error, hint, disabled, noOptionsText = 'No matches' }: SelectProps) {
  const selected = options.find((o) => o.value === value) ?? null;

  return (
    <Autocomplete<SelectOption>
      options={options}
      value={selected}
      onChange={(_, option) => onChange(option?.value ?? '')}
      onBlur={onBlur}
      disabled={disabled}
      autoHighlight
      openOnFocus
      fullWidth
      slots={{ popper: AnimatedPopper }}
      noOptionsText={noOptionsText}
      isOptionEqualToValue={(a, b) => a.value === b.value}
      getOptionLabel={(o) => o.label}
      renderInput={(params) => (
        <TextField {...params} name={name} label={label} error={Boolean(error)} helperText={error ?? hint} />
      )}
    />
  );
}

interface FormSelectProps<T extends FieldValues> {
  control: Control<T>;
  name: FieldPath<T>;
  label: string;
  options: SelectOption[];
  disabled?: boolean;
  noOptionsText?: string;
}

/** `Select` wired to React Hook Form: value, blur and the validation message come from the form. */
export function FormSelect<T extends FieldValues>({ control, name, ...rest }: FormSelectProps<T>) {
  const { field, fieldState } = useController({ control, name });
  return (
    <Select
      {...rest}
      name={field.name}
      value={(field.value as string | undefined) ?? ''}
      onChange={field.onChange}
      onBlur={field.onBlur}
      error={fieldState.error?.message}
    />
  );
}
