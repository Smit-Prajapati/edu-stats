import TextField from '@mui/material/TextField';
import { forwardRef, type ChangeEventHandler, type FocusEventHandler, type HTMLInputTypeAttribute, type ReactNode } from 'react';

export interface InputProps {
  label: string;
  /** Validation message; also turns the field red. */
  error?: string;
  /** Help text under the field. */
  hint?: string;
  type?: HTMLInputTypeAttribute;
  name?: string;
  id?: string;
  value?: string;
  defaultValue?: string;
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  autoFocus?: boolean;
  autoComplete?: string;
  inputMode?: 'text' | 'numeric' | 'decimal' | 'email' | 'tel' | 'search';
  maxLength?: number;
  autoCapitalize?: 'off' | 'none' | 'sentences' | 'words' | 'characters';
  /** Several lines; `rows` sets the height. */
  multiline?: boolean;
  rows?: number;
  /** Icon or button shown at the end of the field. */
  endAdornment?: ReactNode;
  onChange?: ChangeEventHandler<HTMLInputElement | HTMLTextAreaElement>;
  onBlur?: FocusEventHandler<HTMLInputElement | HTMLTextAreaElement>;
}

/**
 * Text field (Material UI TextField, outlined, floating label). Works with React Hook Form's
 * `{...register('field')}` and with plain `value` / `onChange`.
 */
export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, error, hint, type = 'text', inputMode, maxLength, autoComplete, autoCapitalize, endAdornment, ...rest },
  ref,
) {
  // Native date/time pickers always draw a mask, so their label must stay floated.
  const alwaysFloat = type === 'date' || type === 'time' || type === 'datetime-local';
  return (
    <TextField
      {...rest}
      type={type}
      label={label}
      inputRef={ref}
      error={Boolean(error)}
      helperText={error ?? hint}
      fullWidth
      slotProps={{
        inputLabel: alwaysFloat ? { shrink: true } : undefined,
        htmlInput: { inputMode, maxLength, autoComplete, autoCapitalize },
        input: endAdornment ? { endAdornment } : undefined,
        formHelperText: error ? { role: 'alert' } : undefined,
      }}
    />
  );
});
