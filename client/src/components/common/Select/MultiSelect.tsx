import Autocomplete from '@mui/material/Autocomplete';
import Checkbox from '@mui/material/Checkbox';
import TextField from '@mui/material/TextField';
import { useController, type Control, type FieldPath, type FieldValues } from 'react-hook-form';
import { AnimatedPopper, type SelectOption } from './Select';

interface MultiSelectProps {
  label: string;
  options: SelectOption[];
  /** The chosen options' values. */
  value: string[];
  onChange: (values: string[]) => void;
  onBlur?: () => void;
  name?: string;
  error?: string;
  hint?: string;
  /** Shown inside the field while nothing is chosen. */
  placeholder?: string;
  disabled?: boolean;
  noOptionsText?: string;
}

/**
 * Searchable dropdown where several options can be ticked (Material UI Autocomplete with checkboxes).
 * The panel stays open while ticking; chosen options show as chips in the field.
 */
export function MultiSelect({
  label,
  options,
  value,
  onChange,
  onBlur,
  name,
  error,
  hint,
  placeholder,
  disabled,
  noOptionsText = 'No matches',
}: MultiSelectProps) {
  const selected = options.filter((o) => value.includes(o.value));

  return (
    <Autocomplete<SelectOption, true>
      multiple
      disableCloseOnSelect
      limitTags={3}
      options={options}
      value={selected}
      onChange={(_, next) => onChange(next.map((o) => o.value))}
      onBlur={onBlur}
      disabled={disabled}
      fullWidth
      slots={{ popper: AnimatedPopper }}
      noOptionsText={noOptionsText}
      isOptionEqualToValue={(a, b) => a.value === b.value}
      getOptionLabel={(o) => o.label}
      renderOption={(props, option, { selected: isSelected }) => {
        const { key, ...rest } = props as typeof props & { key: string };
        return (
          <li key={key} {...rest}>
            <Checkbox checked={isSelected} tabIndex={-1} disableRipple />
            {option.label}
          </li>
        );
      }}
      renderInput={(params) => (
        <TextField
          {...params}
          name={name}
          label={label}
          placeholder={selected.length === 0 ? placeholder : undefined}
          error={Boolean(error)}
          helperText={error ?? hint}
        />
      )}
    />
  );
}

interface FormMultiSelectProps<T extends FieldValues> {
  control: Control<T>;
  name: FieldPath<T>;
  label: string;
  options: SelectOption[];
  placeholder?: string;
  hint?: string;
  disabled?: boolean;
  noOptionsText?: string;
}

/** `MultiSelect` wired to React Hook Form. */
export function FormMultiSelect<T extends FieldValues>({ control, name, ...rest }: FormMultiSelectProps<T>) {
  const { field, fieldState } = useController({ control, name });
  return (
    <MultiSelect
      {...rest}
      name={field.name}
      value={(field.value as string[] | undefined) ?? []}
      onChange={field.onChange}
      onBlur={field.onBlur}
      error={fieldState.error?.message}
    />
  );
}
