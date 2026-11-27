import { mediaConfig } from '@/config/mediaConfig';

/** The limits the compression follows. Defaults come from `config/mediaConfig.ts`. */
export interface ImageLimits {
  maxWidth: number;
  maxHeight: number;
  jpegQuality: number;
  outputMimeType: string;
  maxInputFileMB: number;
  acceptedMimeTypes: readonly string[];
}

export type ResizePlan =
  /** Already small enough: upload the file as it is. */
  | { action: 'keep' }
  /** Cut `crop` out of the picture (source pixels) and draw it at `target` size. */
  | { action: 'resize'; crop: { x: number; y: number; width: number; height: number }; target: { width: number; height: number } };

/**
 * Decides what to do with a picture of the given size (pure, no browser needed):
 * - within both limits: keep it as it is;
 * - otherwise: take the biggest centred piece that has the shape of the limits (a square for 1000 x 1000) and scale
 *   it down so it fits. Never enlarges: a 1500 x 600 picture becomes 600 x 600, not 1000 x 1000.
 */
export function planResize(width: number, height: number, limits: Pick<ImageLimits, 'maxWidth' | 'maxHeight'>): ResizePlan {
  if (width <= limits.maxWidth && height <= limits.maxHeight) return { action: 'keep' };

  const targetRatio = limits.maxWidth / limits.maxHeight;
  const sourceRatio = width / height;
  const cropWidth = sourceRatio > targetRatio ? Math.round(height * targetRatio) : width;
  const cropHeight = sourceRatio > targetRatio ? height : Math.round(width / targetRatio);

  const scale = Math.min(1, limits.maxWidth / cropWidth, limits.maxHeight / cropHeight);
  return {
    action: 'resize',
    crop: { x: Math.floor((width - cropWidth) / 2), y: Math.floor((height - cropHeight) / 2), width: cropWidth, height: cropHeight },
    target: { width: Math.max(1, Math.round(cropWidth * scale)), height: Math.max(1, Math.round(cropHeight * scale)) },
  };
}

/** A piece of the picture, in the picture's own pixels (after any EXIF rotation). */
export interface CropRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

/**
 * Plans the picture for a piece the user picked in the crop step (pure). The piece is forced inside the picture, then
 * scaled down to fit the limits. Never enlarges. If the pick is the whole picture and that is already within the limits,
 * the file is kept as it is.
 */
export function planSelection(width: number, height: number, selection: CropRect, limits: Pick<ImageLimits, 'maxWidth' | 'maxHeight'>): ResizePlan {
  const cropWidth = clamp(Math.round(selection.width), 1, width);
  const cropHeight = clamp(Math.round(selection.height), 1, height);
  const x = clamp(Math.round(selection.x), 0, width - cropWidth);
  const y = clamp(Math.round(selection.y), 0, height - cropHeight);

  const wholePicture = cropWidth === width && cropHeight === height;
  if (wholePicture && width <= limits.maxWidth && height <= limits.maxHeight) return { action: 'keep' };

  const scale = Math.min(1, limits.maxWidth / cropWidth, limits.maxHeight / cropHeight);
  return {
    action: 'resize',
    crop: { x, y, width: cropWidth, height: cropHeight },
    target: { width: Math.max(1, Math.round(cropWidth * scale)), height: Math.max(1, Math.round(cropHeight * scale)) },
  };
}

export type ImageProblem = 'not_image' | 'too_big' | 'unreadable';

/** A picture that cannot be used, with a message that is safe to show. */
export class ImageError extends Error {
  constructor(
    public readonly problem: ImageProblem,
    message: string,
  ) {
    super(message);
    this.name = 'ImageError';
  }
}

/** Checks the file's type and size before any work is done. Returns the problem, or null when it is acceptable. */
export function checkFile(file: Pick<File, 'type' | 'size'>, limits: Pick<ImageLimits, 'acceptedMimeTypes' | 'maxInputFileMB'>): ImageError | null {
  if (!limits.acceptedMimeTypes.includes(file.type)) {
    const names = limits.acceptedMimeTypes.map((t) => t.replace('image/', '').toUpperCase()).join(', ');
    return new ImageError('not_image', `Choose a photo in one of these formats: ${names}.`);
  }
  if (file.size > limits.maxInputFileMB * 1024 * 1024) {
    return new ImageError('too_big', `That file is larger than ${limits.maxInputFileMB} MB. Choose a smaller photo.`);
  }
  return null;
}

/** What is ready to upload. */
export interface PreparedImage {
  blob: Blob;
  width: number;
  height: number;
  bytes: number;
  /** The size of the picture that was chosen, before any resizing. */
  originalWidth: number;
  originalHeight: number;
  originalBytes: number;
  /** false = the original file is uploaded as it is. */
  resized: boolean;
}

/** "1000 × 1000, 240 KB" */
export function describeImage(image: Pick<PreparedImage, 'width' | 'height' | 'bytes'>): string {
  const size = image.bytes >= 1024 * 1024 ? `${(image.bytes / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(image.bytes / 1024))} KB`;
  return `${image.width} × ${image.height}, ${size}`;
}

interface Decoded {
  source: CanvasImageSource;
  width: number;
  height: number;
  release: () => void;
}

/** Reads the picture with its EXIF rotation applied, so a phone photo taken sideways is the right way up. */
async function decode(file: File): Promise<Decoded> {
  try {
    if (typeof createImageBitmap === 'function') {
      const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
      return { source: bitmap, width: bitmap.width, height: bitmap.height, release: () => bitmap.close() };
    }
  } catch {
    // fall through to the <img> route below
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode(); // browsers draw an <img> with its EXIF orientation applied
    return { source: img, width: img.naturalWidth, height: img.naturalHeight, release: () => URL.revokeObjectURL(url) };
  } catch {
    URL.revokeObjectURL(url);
    throw new ImageError('unreadable', 'That file could not be read as a photo. Try another one.');
  }
}

function toBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new ImageError('unreadable', 'The photo could not be compressed.'))), type, quality);
  });
}

/**
 * Prepares a chosen file for upload, entirely in the browser: refuses wrong types and oversized files, keeps a picture
 * that is already within the limits as it is, and otherwise crops it to the limits' shape and compresses it.
 * With `selection` (the piece picked in the crop step) that piece is cut out instead of the automatic centre crop.
 */
export async function prepareImage(file: File, limits: ImageLimits = mediaConfig.image, selection?: CropRect): Promise<PreparedImage> {
  const problem = checkFile(file, limits);
  if (problem) throw problem;

  const decoded = await decode(file);
  try {
    const plan = selection ? planSelection(decoded.width, decoded.height, selection, limits) : planResize(decoded.width, decoded.height, limits);
    const original = { originalWidth: decoded.width, originalHeight: decoded.height, originalBytes: file.size };
    if (plan.action === 'keep') {
      return { blob: file, width: decoded.width, height: decoded.height, bytes: file.size, resized: false, ...original };
    }

    const canvas = document.createElement('canvas');
    canvas.width = plan.target.width;
    canvas.height = plan.target.height;
    const context = canvas.getContext('2d');
    if (!context) throw new ImageError('unreadable', 'The photo could not be compressed in this browser.');
    context.imageSmoothingQuality = 'high';
    const { crop, target } = plan;
    context.drawImage(decoded.source, crop.x, crop.y, crop.width, crop.height, 0, 0, target.width, target.height);

    const blob = await toBlob(canvas, limits.outputMimeType, limits.jpegQuality);
    return { blob, width: target.width, height: target.height, bytes: blob.size, resized: true, ...original };
  } finally {
    decoded.release();
  }
}
