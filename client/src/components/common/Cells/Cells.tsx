import Box from '@mui/material/Box';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { mediaConfig } from '@/config/mediaConfig';
import { styled } from '@/styles/styled';
import { Avatar } from '../Avatar/Avatar';
import { IconDisc } from '../IconDisc/IconDisc';
import { Row, Stack } from '../Layout/Layout';
import { Text } from '../Text/Text';

const ActionsBox = styled(Box)({ display: 'flex', justifyContent: 'flex-end' });

const TitleLink = styled(Link)(({ theme }) => ({
  fontWeight: theme.app.typography.fontWeight.medium,
  color: theme.app.colors.textStrong,
  textDecoration: 'none',
  overflow: 'hidden',
  whiteSpace: 'nowrap',
  textOverflow: 'ellipsis',
  '&:hover': { textDecoration: 'underline' },
}));

interface IconCellProps {
  icon: ReactNode;
  title: string;
  subtitle?: string;
  /** Makes the title a link (keyboard-friendly navigation to a detail page). */
  to?: string;
}

/** Round icon + title (+ subtitle): first column of a table, like `PersonCell` for people. */
export function IconCell({ icon, title, subtitle, to }: IconCellProps) {
  return (
    <Row>
      <IconDisc>{icon}</IconDisc>
      <Stack gap={0} grow>
        {to ? (
          <TitleLink to={to}>{title}</TitleLink>
        ) : (
          <Text weight="medium" tone="strong" truncate>
            {title}
          </Text>
        )}
        {subtitle && (
          <Text variant="small" tone="muted" truncate>
            {subtitle}
          </Text>
        )}
      </Stack>
    </Row>
  );
}

/** Avatar (the photo when there is one, else initials) + name (+ optional badge) for the first column of a people table. */
export function PersonCell({ name, photoUrl, badge }: { name: string; photoUrl?: string | null; badge?: ReactNode }) {
  return (
    <Row>
      <Avatar name={name} src={photoUrl} size={mediaConfig.avatarSizes.list} />
      <Text weight="medium" tone="strong" truncate>
        {name}
      </Text>
      {badge}
    </Row>
  );
}

/** Buttons at the end of a table row. */
export function RowActions({ children }: { children: ReactNode }) {
  // Clicking an action must not also trigger the row's own click (open the detail page).
  return (
    <ActionsBox onClick={(e) => e.stopPropagation()}>
      <Row gap={1} justify="end">
        {children}
      </Row>
    </ActionsBox>
  );
}
