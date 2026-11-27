import Dialog from '@mui/material/Dialog';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Grow from '@mui/material/Grow';
import Slide from '@mui/material/Slide';
import { useTheme } from '@mui/material/styles';
import useMediaQuery from '@mui/material/useMediaQuery';
import { X } from 'lucide-react';
import { forwardRef, useId, useRef, type ReactElement, type ReactNode, type Ref } from 'react';
import type { TransitionProps } from '@mui/material/transitions';
import { styled } from '@/styles/styled';
import { IconButton } from '../Button/Button';
import { Row } from '../Layout/Layout';
import { Text } from '../Text/Text';

interface ModalProps {
  open: boolean;
  title: string;
  onClose: () => void;
  /** Called once the open animation has finished and the dialog has its real size (for content that measures itself). */
  onOpened?: () => void;
  children: ReactNode;
}

/** Bottom sheet on phones, centred dialog on larger screens. */
const Sheet = styled(Dialog)(({ theme }) => ({
  '& .MuiDialog-paper': {
    width: '100%',
    maxWidth: theme.app.sizes.modalWidth,
    maxHeight: '92vh',
  },
  [theme.breakpoints.down('md')]: {
    '& .MuiDialog-container': { alignItems: 'flex-end' },
    '& .MuiDialog-paper': {
      margin: 0,
      maxWidth: '100%',
      borderRadius: `${theme.app.radius.lg} ${theme.app.radius.lg} 0 0`,
    },
  },
}));

const SlideUp = forwardRef(function SlideUp(props: TransitionProps & { children: ReactElement }, ref: Ref<unknown>) {
  return <Slide direction="up" ref={ref} {...props} />;
});

/**
 * Dialog (Material UI Dialog): focus trap, Escape, backdrop click and enter/exit animation come with it.
 * While the exit animation plays the parent has usually already cleared its data, so the last title and
 * content stay on screen instead of a half-emptied dialog.
 */
export function Modal({ open, title, onClose, onOpened, children }: ModalProps) {
  const titleId = useId();
  const theme = useTheme();
  const desktop = useMediaQuery(theme.breakpoints.up('md'));

  const shown = useRef({ title, children });
  if (open) shown.current = { title, children };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      aria-labelledby={titleId}
      slots={{ transition: desktop ? Grow : SlideUp }}
      slotProps={{ transition: { onEntered: onOpened } }}
    >
      <DialogTitle component="div">
        <Row justify="between">
          <Text variant="heading" component="h2" id={titleId}>
            {shown.current.title}
          </Text>
          <IconButton aria-label="Close" onClick={onClose}>
            <X size={18} />
          </IconButton>
        </Row>
      </DialogTitle>
      <DialogContent>{shown.current.children}</DialogContent>
    </Sheet>
  );
}
