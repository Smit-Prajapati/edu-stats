import FormControlLabel from '@mui/material/FormControlLabel';
import MuiSwitch from '@mui/material/Switch';
import { useController, type Control, type FieldPath, type FieldValues } from 'react-hook-form';

interface SwitchProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}

/** On/off setting (Material UI Switch with its label). */
export function Switch({ label, checked, onChange, disabled }: SwitchProps) {
  return (
    <FormControlLabel
      label={label}
      disabled={disabled}
      control={<MuiSwitch checked={checked} onChange={(_, next) => onChange(next)} />}
    />
  );
}

interface FormSwitchProps<T extends FieldValues> {
  control: Control<T>;
  name: FieldPath<T>;
  label: string;
  disabled?: boolean;
}

/** `Switch` wired to React Hook Form. */
export function FormSwitch<T extends FieldValues>({ control, name, label, disabled }: FormSwitchProps<T>) {
  const { field } = useController({ control, name });
  return <Switch label={label} disabled={disabled} checked={Boolean(field.value)} onChange={field.onChange} />;
}
