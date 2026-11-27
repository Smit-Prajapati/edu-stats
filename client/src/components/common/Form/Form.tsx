import Alert from '@mui/material/Alert';
import MuiStack from '@mui/material/Stack';
import type { FormEventHandler, ReactNode } from 'react';

interface FormProps {
  onSubmit: FormEventHandler<HTMLFormElement>;
  children: ReactNode;
}

/** Vertical form layout with consistent field spacing. Validation is done by React Hook Form + Zod, not the browser. */
export function Form({ onSubmit, children }: FormProps) {
  return (
    <MuiStack component="form" noValidate spacing={5} useFlexGap onSubmit={onSubmit}>
      {children}
    </MuiStack>
  );
}

/** Inline error summary at the top/bottom of a form. */
export function FormError({ children }: { children: ReactNode }) {
  return (
    <Alert severity="error" role="alert">
      {children}
    </Alert>
  );
}
