import { Crop, ImagePlus } from 'lucide-react';
import { useEffect, useState, type ChangeEvent } from 'react';
import { Avatar, Button, FormError, ImageCropper, Modal, Row, Skeleton, Stack, Text, type PickedArea } from '@/components/common';
import { mediaConfig } from '@/config/mediaConfig';
import type { useImageCompression } from '@/hooks/useImageCompression';
import { styled } from '@/styles/styled';
import { describeImage } from '@/utils/imageCompression';

/** The real file input stays out of sight; the button above it opens it. */
const FileInput = styled('input')({
  position: 'absolute',
  width: 1,
  height: 1,
  margin: -1,
  padding: 0,
  border: 0,
  overflow: 'hidden',
  clip: 'rect(0 0 0 0)',
  whiteSpace: 'nowrap',
});

const asLabel = { component: 'label' } as object;

interface Props {
  /** The picker state from `useImageCompression()`; the parent keeps it so it can upload `state.image.blob`. */
  picker: ReturnType<typeof useImageCompression>;
  /** Whose photo this is (shown beside the picture). */
  name: string;
  /** The photo the student has now, shown until a new one is chosen. */
  currentPhotoUrl?: string | null;
  /** Text shown before anything is chosen. */
  idleText: string;
  /** Called when the person chooses a file (so the parent can clear an earlier upload error). */
  onPick?: () => void;
  disabled?: boolean;
}

/**
 * Choose a photo, see exactly what will be uploaded, and frame it. The picture is cropped and compressed in the
 * browser (sizes in `config/mediaConfig.ts`). A newly chosen photo opens the crop window straight away; Back keeps the
 * automatic centre crop, and "Adjust" opens the window again. Used by the Add student and Student photo dialogs.
 */
export function PhotoField({ picker, name, currentPhotoUrl, idleText, onPick, disabled = false }: Props) {
  const [adjusting, setAdjusting] = useState(false);
  const [picked, setPicked] = useState<{ area: PickedArea | null; changed: boolean }>({ area: null, changed: false });
  const [openWhenReady, setOpenWhenReady] = useState(false);
  /** The crop window has finished opening. The cropper measures itself when it mounts, so it waits for this. */
  const [stageReady, setStageReady] = useState(false);

  const status = picker.state.status;
  const ready = picker.state.status === 'ready' ? picker.state : null;

  const openAdjust = () => {
    setPicked({ area: null, changed: false });
    setStageReady(false);
    setAdjusting(true);
  };

  // A newly chosen photo goes straight to the crop window; the person can still skip it with Back.
  useEffect(() => {
    if (!openWhenReady) return;
    if (status === 'ready') {
      setOpenWhenReady(false);
      openAdjust();
    } else if (status === 'error') {
      setOpenWhenReady(false);
    }
  }, [openWhenReady, status]);

  // The parent cleared the photo (a dialog was reopened): close anything that was open.
  useEffect(() => {
    if (status === 'idle') {
      setAdjusting(false);
      setOpenWhenReady(false);
    }
  }, [status]);

  const onFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = ''; // choosing the same file again still counts as a change
    onPick?.();
    setAdjusting(false);
    if (file) {
      setOpenWhenReady(true);
      void picker.choose(file);
    }
  };

  // Apply: use the framing only when it was really moved or zoomed; otherwise nothing is decided and the result stays.
  const applyAdjust = () => {
    setAdjusting(false);
    if (picked.changed && picked.area) void picker.adjust(picked.area);
  };

  const preparing = status === 'processing' || picker.busy;
  const problem = picker.state.status === 'error' ? picker.state.message : ready?.adjustError ? ready.adjustError : null;

  return (
    <>
      <Stack gap={4}>
        <Row gap={4}>
          <Avatar name={name} src={ready?.previewUrl ?? currentPhotoUrl} size={mediaConfig.avatarSizes.profile} />
          <Stack gap={1} grow>
            <Text weight="medium" tone="strong" truncate>
              {name}
            </Text>
            {preparing && (
              <Text variant="small" tone="muted">
                Preparing the photo…
              </Text>
            )}
            {ready && (
              <>
                <Text variant="small" tone="secondary">
                  {describeImage(ready.image)}
                </Text>
                <Text variant="caption" tone="muted">
                  {ready.adjusted
                    ? 'Cropped to your framing and compressed.'
                    : ready.image.resized
                      ? `Cropped and compressed from ${ready.image.originalWidth} × ${ready.image.originalHeight}.`
                      : 'Small enough to upload as it is.'}
                </Text>
              </>
            )}
            {status === 'idle' && (
              <Text variant="small" tone="muted">
                {idleText}
              </Text>
            )}
          </Stack>
        </Row>

        <Row wrap gap={2}>
          <Button variant="secondary" startIcon={<ImagePlus size={18} />} disabled={disabled} {...asLabel}>
            {ready ? 'Choose another photo' : 'Choose photo'}
            <FileInput type="file" accept={mediaConfig.image.acceptedMimeTypes.join(',')} onChange={onFile} disabled={disabled} />
          </Button>
          {ready && (
            <Button variant="secondary" startIcon={<Crop size={18} />} disabled={disabled || preparing} onClick={openAdjust}>
              Adjust
            </Button>
          )}
        </Row>

        {problem && <FormError>{problem}</FormError>}
      </Stack>

      <Modal
        open={Boolean(ready) && adjusting}
        title="Adjust photo"
        onClose={() => setAdjusting(false)}
        onOpened={() => setStageReady(true)}
      >
        <Stack gap={4}>
          {ready && !stageReady && <Skeleton height={`${mediaConfig.crop.areaHeight}px`} />}
          {ready && stageReady && (
            <ImageCropper
              src={ready.sourceUrl}
              aspect={mediaConfig.crop.aspect}
              minZoom={mediaConfig.crop.minZoom}
              maxZoom={mediaConfig.crop.maxZoom}
              zoomStep={mediaConfig.crop.zoomStep}
              height={mediaConfig.crop.areaHeight}
              onChange={(area, changed) => setPicked({ area, changed })}
            />
          )}
          <Button fullWidth onClick={applyAdjust}>
            Apply
          </Button>
          <Button variant="secondary" fullWidth onClick={() => setAdjusting(false)}>
            Back
          </Button>
        </Stack>
      </Modal>
    </>
  );
}
