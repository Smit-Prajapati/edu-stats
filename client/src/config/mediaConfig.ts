/**
 * Student photo settings (browser side). Change a value here and the whole app follows; no logic depends on the
 * numbers. The server has its own matching file for Cloudinary folders and delivery sizes:
 * server/src/config/mediaConfig.ts.
 */
export const mediaConfig = {
  /** Compression that runs in the browser BEFORE a photo is uploaded. */
  image: {
    /**
     * Largest picture that is uploaded as it is. A bigger picture is cropped (centre, to the shape of these two
     * numbers: 1000 x 1000 = a square) and scaled down to fit. A picture that is already within these limits is never
     * changed or enlarged.
     */
    maxWidth: 1000,
    maxHeight: 1000,
    /** JPEG quality of a resized picture, 0 (smallest file) to 1 (best quality). */
    jpegQuality: 0.82,
    /** File type of a resized picture. */
    outputMimeType: 'image/jpeg',
    /** Biggest file that may be chosen at all, in megabytes. Bigger files are refused before anything is processed. */
    maxInputFileMB: 10,
    /** File types the picker accepts. Keep in step with `allowedFormats` in the server's mediaConfig. */
    acceptedMimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
  },

  /** The optional "Adjust" step: the staff member drags and zooms the photo inside a frame before it is compressed. */
  crop: {
    /** Shape of the frame, width / height. 1 = square. Keep it equal to the shape of maxWidth x maxHeight above. */
    aspect: 1,
    /** Smallest zoom. 1 = the photo just fills the frame, so there are never empty edges. */
    minZoom: 1,
    /** Biggest zoom: 3 = three times closer. */
    maxZoom: 3,
    /** How far one step of the zoom slider moves. */
    zoomStep: 0.05,
    /** Height of the crop area in the dialog, in pixels. */
    areaHeight: 300,
  },

  /**
   * How big a student's picture is drawn on screen. Numbers are pixels; the board uses a CSS size so it follows
   * the height of the screen like the rest of the board.
   */
  avatarSizes: {
    /** Round picture in tables and lists. */
    list: 40,
    /** Top bar. */
    header: 36,
    /** Student home and the photo dialog's preview. */
    profile: 88,
    /** Smartboard rows and tiles (about the height of a rank circle). */
    board: 'clamp(3rem, 10vh, 7rem)',
  },
} as const;

/** `maxInputFileMB` in bytes. */
export const maxInputFileBytes = mediaConfig.image.maxInputFileMB * 1024 * 1024;
