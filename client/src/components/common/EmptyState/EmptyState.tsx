import Box from '@mui/material/Box';
import type { ReactNode } from 'react';
import { styled } from '@/styles/styled';
import { Stack } from '../Layout/Layout';
import { Text } from '../Text/Text';

interface EmptyStateProps {
  title: string;
  description?: string;
  action?: ReactNode;
}

const Wrapper = styled(Box)(({ theme }) => ({
  padding: `${theme.app.spacing[12]} ${theme.app.spacing[4]}`,
  textAlign: 'center',
}));

const Narrow = styled(Box)({ maxWidth: '28rem' });

/** Shown in place of a list or table with nothing to show: say what is missing and offer the next step. */
export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <Wrapper>
      <Stack gap={2} align="center">
        <Text variant="heading" align="center">
          {title}
        </Text>
        {description && (
          <Narrow>
            <Text tone="muted" align="center">
              {description}
            </Text>
          </Narrow>
        )}
        {action}
      </Stack>
    </Wrapper>
  );
}
