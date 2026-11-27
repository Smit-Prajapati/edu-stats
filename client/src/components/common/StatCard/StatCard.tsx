import MuiCard from '@mui/material/Card';
import CardActionArea from '@mui/material/CardActionArea';
import type { LucideIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { styled, transient } from '@/styles/styled';
import { IconDisc } from '../IconDisc/IconDisc';
import { Stack } from '../Layout/Layout';
import { Skeleton } from '../Skeleton/Skeleton';
import { Text } from '../Text/Text';

interface StatCardProps {
  label: string;
  /** A number, or short text such as "3 / 6" or a dash when there is nothing to show. */
  value?: number | string;
  icon: LucideIcon;
  /** Index into the theme's identity colours (pink, yellow, blue, green). */
  variant: number;
  to: string;
  loading?: boolean;
}

const Tile = styled(MuiCard, { shouldForwardProp: transient })<{ $variant: number }>(({ theme, $variant }) => {
  const color = theme.app.variants[$variant % theme.app.variants.length]!;
  return {
    backgroundColor: color.bg,
    color: color.ink,
    borderRadius: theme.app.radius.lg,
    boxShadow: 'none',
    transition: theme.transitions.create('transform'),
    '&:hover': { transform: 'translateY(-2px)' },
    '& .MuiCardActionArea-root': { padding: theme.spacing(5) },
  };
});

export function StatCard({ label, value, icon: Icon, variant, to, loading }: StatCardProps) {
  return (
    <Tile $variant={variant}>
      <CardActionArea component={Link} to={to} aria-label={`${label}: ${loading ? 'loading' : value}`}>
        <Stack gap={3}>
          <IconDisc size="lg" tone="glass">
            <Icon size={20} aria-hidden />
          </IconDisc>
          {loading ? (
            <Skeleton width="3.5rem" height="2.25rem" />
          ) : (
            <Text variant="title" tone="inherit" weight="bold">
              {value}
            </Text>
          )}
          <Text variant="small" tone="inherit" weight="medium">
            {label}
          </Text>
        </Stack>
      </CardActionArea>
    </Tile>
  );
}
