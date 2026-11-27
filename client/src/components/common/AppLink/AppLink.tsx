import Link from '@mui/material/Link';
import type { MouseEvent, ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { styled, transient } from '@/styles/styled';

const Anchor = styled(Link, { shouldForwardProp: transient })<{ $emphasis: boolean; $plain: boolean }>(({ theme, $emphasis, $plain }) => ({
  ...($plain && { color: theme.app.colors.textPrimary }),
  ...($emphasis && { fontWeight: theme.app.typography.fontWeight.medium, color: theme.app.colors.textPrimary }),
}));

interface AppLinkProps {
  to: string;
  children: ReactNode;
  /** Bold, body-coloured link for calls to action instead of the default blue text link. */
  emphasis?: boolean;
  /** Body-coloured link (breadcrumbs) instead of the default blue one. */
  plain?: boolean;
  onClick?: () => void;
}

/**
 * In-app link (Material UI Link): a real anchor, so right-click and "open in new tab" work, but a plain
 * click navigates through the router without reloading the page.
 */
export function AppLink({ to, children, emphasis = false, plain = false, onClick }: AppLinkProps) {
  const navigate = useNavigate();

  const go = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.();
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    navigate(to);
  };

  return (
    <Anchor href={to} onClick={go} underline="hover" color="info" $emphasis={emphasis} $plain={plain}>
      {children}
    </Anchor>
  );
}
