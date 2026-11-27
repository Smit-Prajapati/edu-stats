import Box from '@mui/material/Box';
import Fade from '@mui/material/Fade';
import type { ReactNode } from 'react';

interface PageTransitionProps {
  /** Changes when the page changes (the route path), so the new page fades in. */
  transitionKey: string;
  children: ReactNode;
}

/**
 * Fades each page in on navigation. Opacity only: a transform here would become the containing block of
 * position: fixed children and drag every dialog out of the viewport.
 */
export function PageTransition({ transitionKey, children }: PageTransitionProps) {
  return (
    <Fade key={transitionKey} in appear>
      <Box>{children}</Box>
    </Fade>
  );
}
