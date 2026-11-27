/**
 * Student photo settings (server side). Change a value here and the whole app follows; no logic depends on the
 * numbers. The browser has its own matching file for the compression limits: client/src/config/mediaConfig.ts.
 */
export const mediaConfig = {
  /** Top-level Cloudinary folder. Photos land in `<folderPrefix>/<schoolId>/<studentFolder>/`, one folder tree per school. */
  folderPrefix: 'edustats',
  studentFolder: 'students',

  /** Image formats Cloudinary accepts for an upload (checked by Cloudinary itself, because it is part of the signature). */
  allowedFormats: ['jpg', 'jpeg', 'png', 'webp'],

  /**
   * How long a signed upload stays usable (seconds). The photo must be uploaded and saved within this time;
   * after that the server refuses the id and the user has to start again.
   */
  signatureValiditySeconds: 15 * 60,

  /** Random bytes in the unguessable part of a photo's id (24 hex characters at 12 bytes). */
  publicIdRandomBytes: 12,

  /**
   * Sizes of the pictures the app asks Cloudinary to deliver (pixels, square). Make them about twice the size the
   * screen shows them at, so they stay sharp on high-density displays. The client's display sizes are in
   * client/src/config/mediaConfig.ts.
   */
  delivery: {
    /** Small round pictures in tables and lists. */
    thumb: { width: 96, height: 96 },
    /** Student home, leaderboards and the top bar. */
    avatar: { width: 256, height: 256 },
    /** Smartboard rows and tiles, read from across a classroom. */
    board: { width: 512, height: 512 },
  },

  /**
   * Added to every delivered picture: crop to a square around the face (c_fill, g_face), pick the best format
   * (f_auto) and quality (q_auto) for the viewer's browser.
   */
  deliveryTransformation: 'c_fill,g_face,q_auto,f_auto',

  /** Network limit for calls from this server to Cloudinary (milliseconds). */
  requestTimeoutMs: 10_000,
} as const;

export type PhotoPreset = keyof typeof mediaConfig.delivery;
