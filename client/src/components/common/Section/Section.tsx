import type { ReactNode } from 'react';
import { Stack } from '../Layout/Layout';
import { Text } from '../Text/Text';

interface SectionProps {
  title: string;
  children: ReactNode;
}

/** A titled group inside a page or dialog: small caps heading, then the content. */
export function Section({ title, children }: SectionProps) {
  return (
    <Stack gap={3}>
      <Text variant="overline" tone="muted" component="h3">
        {title}
      </Text>
      {children}
    </Stack>
  );
}
