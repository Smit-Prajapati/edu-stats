import Box from '@mui/material/Box';
import { CloudOff } from 'lucide-react';
import type { ReactNode } from 'react';
import { styled } from '@/styles/styled';
import { Badge } from '../Badge/Badge';
import { Row } from '../Layout/Layout';

const Frame = styled(Box)(({ theme }) => ({
  flex: 1,
  minHeight: 0,
  display: 'flex',
  flexDirection: 'column',
  gap: theme.app.spacing[3],
  padding: `${theme.app.spacing[2]} ${theme.app.spacing[8]} 0`,
  overflow: 'hidden',
}));

const Body = styled(Box)({ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' });

interface BoardSlideFrameProps {
  /** The last refresh failed. The slide keeps showing what it had and says it is reconnecting. */
  offline?: boolean;
  children: ReactNode;
}

/** One slide's body. Its title is in the stage's header, which stays in place while slides change. */
export function BoardSlideFrame({ offline = false, children }: BoardSlideFrameProps) {
  return (
    <Frame>
      {offline && (
        <Row justify="end">
          <Badge tone="neutral">
            <Row gap={1}>
              <CloudOff size={14} aria-hidden /> Reconnecting…
            </Row>
          </Badge>
        </Row>
      )}
      <Body>{children}</Body>
    </Frame>
  );
}
