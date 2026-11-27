import { useCallback, useEffect, useRef, useState } from 'react';
import { mediaConfig } from '@/config/mediaConfig';
import { prepareImage, type CropRect, type PreparedImage } from '@/utils/imageCompression';

type State =
  | { status: 'idle' }
  | { status: 'processing' }
  | {
      status: 'ready';
      image: PreparedImage;
      /** What will be uploaded. */
      previewUrl: string;
      /** The picture that was chosen, upright, for the crop step. */
      sourceUrl: string;
      /** true = the framing was picked by hand in the crop step (false = the automatic centre crop). */
      adjusted: boolean;
      /** Why the last adjustment failed; the previous result is still the one to upload. */
      adjustError?: string;
    }
  | { status: 'error'; message: string };

const MESSAGE = 'That photo could not be used.';

/**
 * Picks a photo and prepares it for upload in the browser (see `prepareImage`): checks type and size, crops and
 * compresses a picture that is too big, keeps a small one as it is. `previewUrl` shows what will be uploaded.
 * `adjust(area)` redoes it with a piece picked by hand in the crop step; `backToAutomatic()` goes back to the default.
 */
export function useImageCompression() {
  const [state, setState] = useState<State>({ status: 'idle' });
  /** true while a hand-picked piece (or the return to the automatic crop) is being prepared. */
  const [busy, setBusy] = useState(false);
  const run = useRef(0);
  const file = useRef<File | null>(null);
  const urls = useRef<{ preview: string | null; source: string | null }>({ preview: null, source: null });

  const forgetPreview = () => {
    if (urls.current.preview) URL.revokeObjectURL(urls.current.preview);
    urls.current.preview = null;
  };
  const forgetAll = () => {
    forgetPreview();
    if (urls.current.source) URL.revokeObjectURL(urls.current.source);
    urls.current.source = null;
    file.current = null;
  };

  const choose = useCallback(async (chosen: File) => {
    const id = ++run.current;
    forgetAll();
    setBusy(false);
    setState({ status: 'processing' });
    try {
      const image = await prepareImage(chosen);
      if (id !== run.current) return; // a newer choice replaced this one
      file.current = chosen;
      urls.current.preview = URL.createObjectURL(image.blob);
      urls.current.source = URL.createObjectURL(chosen);
      setState({ status: 'ready', image, previewUrl: urls.current.preview, sourceUrl: urls.current.source, adjusted: false });
    } catch (err) {
      if (id !== run.current) return;
      setState({ status: 'error', message: err instanceof Error ? err.message : MESSAGE });
    }
  }, []);

  /** Prepares the chosen file again, from the picked piece (or the automatic crop when `area` is left out). */
  const redo = useCallback(async (area?: CropRect) => {
    const chosen = file.current;
    if (!chosen) return;
    const id = ++run.current;
    setBusy(true);
    try {
      const image = await prepareImage(chosen, mediaConfig.image, area);
      if (id !== run.current) return;
      forgetPreview();
      urls.current.preview = URL.createObjectURL(image.blob);
      setState({ status: 'ready', image, previewUrl: urls.current.preview, sourceUrl: urls.current.source ?? '', adjusted: Boolean(area) });
    } catch (err) {
      if (id !== run.current) return;
      const message = err instanceof Error ? err.message : MESSAGE;
      // Keep the previous result: only the adjustment failed.
      setState((current) => (current.status === 'ready' ? { ...current, adjustError: message } : { status: 'error', message }));
    } finally {
      if (id === run.current) setBusy(false);
    }
  }, []);

  const adjust = useCallback((area: CropRect) => redo(area), [redo]);
  const backToAutomatic = useCallback(() => redo(), [redo]);

  const reset = useCallback(() => {
    run.current += 1;
    forgetAll();
    setBusy(false);
    setState({ status: 'idle' });
  }, []);

  useEffect(
    () => () => {
      run.current += 1;
      forgetAll();
    },
    [],
  );

  return { state, busy, choose, adjust, backToAutomatic, reset };
}
