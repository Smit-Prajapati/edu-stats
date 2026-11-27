import Box from '@mui/material/Box';
import Slider from '@mui/material/Slider';
import { RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import { useEffect, useState } from 'react';
import Cropper from 'react-easy-crop';
import { styled, transient } from '@/styles/styled';
import { Button } from '../Button/Button';
import { Row, Stack } from '../Layout/Layout';
import { Text } from '../Text/Text';

/** A piece of the picture in its own pixels. */
export interface PickedArea {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface ImageCropperProps {
  /** Address of the picture to adjust (an object URL of the chosen file). */
  src: string;
  /** Shape of the frame, width / height (1 = square). */
  aspect: number;
  minZoom: number;
  maxZoom: number;
  zoomStep: number;
  /** Height of the crop area in pixels. */
  height: number;
  /**
   * Called when the framed piece is known or changes. `changed` is false until the user has dragged or zoomed (and
   * again after Reset): the starting frame is only the centre, so nothing has been decided yet.
   */
  onChange: (area: PickedArea | null, changed: boolean) => void;
}

const Stage = styled(Box, { shouldForwardProp: transient })<{ $height: number }>(({ theme, $height }) => ({
  position: 'relative',
  height: $height,
  overflow: 'hidden',
  borderRadius: theme.app.radius.lg,
  backgroundColor: theme.app.colors.surfaceSunken,
  // the cropper must not scroll the dialog when it is dragged on a touch screen
  touchAction: 'none',
}));

const ZoomSlider = styled(Slider)({ flex: 1 });
/**
 * Drag and zoom a picture inside a fixed frame (react-easy-crop). Zoom is a Material UI Slider, and pinch also
 * works on touch screens. The picture always covers the frame, so the result has no empty edges.
 */
export function ImageCropper({ src, aspect, minZoom, maxZoom, zoomStep, height, onChange }: ImageCropperProps) {
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(minZoom);
  const [area, setArea] = useState<PickedArea | null>(null);
  const [changed, setChanged] = useState(false);

  useEffect(() => {
    onChange(area, changed);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [area, changed]);

  const reset = () => {
    setCrop({ x: 0, y: 0 });
    setZoom(minZoom);
    setChanged(false);
  };

  return (
    <Stack gap={3}>
      <Stage $height={height}>
        <Cropper
          image={src}
          objectFit="contain"
          crop={crop}
          zoom={zoom}
          aspect={aspect}
          minZoom={minZoom}
          maxZoom={maxZoom}
          onCropChange={(next) => {
            setCrop(next);
            setChanged(true);
          }}
          onZoomChange={(next) => {
            setZoom(next);
            setChanged(true);
          }}
          onCropComplete={(_, pixels) => setArea({ x: pixels.x, y: pixels.y, width: pixels.width, height: pixels.height })}
        />
      </Stage>
      <Row gap={3}>
        <ZoomOut size={18} aria-hidden />
        <ZoomSlider
          aria-label="Zoom"
          min={minZoom}
          max={maxZoom}
          step={zoomStep}
          value={zoom}
          onChange={(_, value) => {
            setZoom(value as number);
            setChanged(true);
          }}
        />
        <ZoomIn size={18} aria-hidden />
        <Button size="sm" variant="ghost" startIcon={<RotateCcw size={16} />} disabled={!changed} onClick={reset}>
          Reset
        </Button>
      </Row>
      <Text variant="caption" tone="muted">
        Drag the photo to move it. Use the slider or pinch to zoom.
      </Text>
    </Stack>
  );
}
