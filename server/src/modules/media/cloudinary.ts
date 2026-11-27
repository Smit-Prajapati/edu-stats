import crypto from 'node:crypto';
import { env } from '../../config/env';
import { mediaConfig, type PhotoPreset } from '../../config/mediaConfig';

/**
 * Cloudinary access for student photos, using only node:crypto and fetch (no SDK).
 * The API secret is read here and never leaves this file: it is not logged, not returned and not put in errors.
 */

export interface CloudinaryConfig {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
}

/** The credentials from the environment, or null while photo upload is not set up. */
export function cloudinaryConfig(): CloudinaryConfig | null {
  const { CLOUDINARY_CLOUD_NAME: cloudName, CLOUDINARY_API_KEY: apiKey, CLOUDINARY_API_SECRET: apiSecret } = env;
  return cloudName && apiKey && apiSecret ? { cloudName, apiKey, apiSecret } : null;
}

/**
 * Cloudinary's signature: the parameters sorted by name and joined as `a=1&b=2`, followed by the secret, hashed
 * with SHA-1. `file`, `api_key`, `resource_type` and `signature` itself are never part of it.
 */
export function signParams(params: Record<string, string | number>, apiSecret: string): string {
  const toSign = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join('&');
  return crypto.createHash('sha1').update(toSign + apiSecret).digest('hex');
}

/** `<prefix>/<schoolId>/students`: the one folder a school's student photos may live in. */
export const studentFolder = (schoolId: string) => `${mediaConfig.folderPrefix}/${schoolId}/${mediaConfig.studentFolder}`;

/**
 * A fresh, unguessable id for one upload: `<folder>/<unix seconds>_<random hex>`. The time makes an id expire
 * (see `isValidPublicId`), the random part makes it impossible to guess.
 */
export function newPublicId(schoolId: string, nowMs = Date.now()): string {
  const random = crypto.randomBytes(mediaConfig.publicIdRandomBytes).toString('hex');
  return `${studentFolder(schoolId)}/${Math.floor(nowMs / 1000)}_${random}`;
}

/**
 * Whether a photo id is one this server issued for this school, recently enough. Anything else (another
 * school's folder, a made-up path, an old id) is refused, so a school can never point a student at someone else's picture.
 */
export function isValidPublicId(schoolId: string, publicId: string, nowMs = Date.now()): boolean {
  const prefix = `${studentFolder(schoolId)}/`;
  if (!publicId.startsWith(prefix)) return false;
  const randomLength = mediaConfig.publicIdRandomBytes * 2;
  const match = new RegExp(`^([0-9]{9,12})_[a-f0-9]{${randomLength}}$`).exec(publicId.slice(prefix.length));
  if (!match) return false;
  const issuedMs = Number(match[1]) * 1000;
  return issuedMs <= nowMs + 60_000 && nowMs - issuedMs <= mediaConfig.signatureValiditySeconds * 1000;
}

/** Whether an id has the shape of a photo that belongs to this school (used when removing, where age does not matter). */
export function belongsToSchool(schoolId: string, publicId: string): boolean {
  return publicId.startsWith(`${studentFolder(schoolId)}/`);
}

/** What the browser needs to upload one photo straight to Cloudinary. */
export interface SignedUpload {
  cloudName: string;
  apiKey: string;
  /** POST the file to this address as multipart form data, together with `params` and `signature`. */
  uploadUrl: string;
  publicId: string;
  /** Exactly the fields that were signed. They must be sent unchanged. */
  params: Record<string, string>;
  signature: string;
  expiresInSeconds: number;
}

/** Signs an upload of one photo for the given school. Throws nothing: the caller checks `cloudinaryConfig()` first. */
export function buildSignedUpload(config: CloudinaryConfig, schoolId: string, nowMs = Date.now()): SignedUpload {
  const publicId = newPublicId(schoolId, nowMs);
  const params = {
    allowed_formats: mediaConfig.allowedFormats.join(','),
    public_id: publicId,
    timestamp: String(Math.floor(nowMs / 1000)),
  };
  return {
    cloudName: config.cloudName,
    apiKey: config.apiKey,
    uploadUrl: `https://api.cloudinary.com/v1_1/${config.cloudName}/image/upload`,
    publicId,
    params,
    signature: signParams(params, config.apiSecret),
    expiresInSeconds: mediaConfig.signatureValiditySeconds,
  };
}

/**
 * The address of a student's picture at one of the preset sizes, or null when there is no photo or Cloudinary is
 * not set up. Built from the constants, so a size change in `mediaConfig` is picked up everywhere.
 */
export function photoUrl(publicId: string | null | undefined, preset: PhotoPreset, cloudName = cloudinaryConfig()?.cloudName): string | null {
  if (!publicId || !cloudName) return null;
  const { width, height } = mediaConfig.delivery[preset];
  return `https://res.cloudinary.com/${cloudName}/image/upload/${mediaConfig.deliveryTransformation},w_${width},h_${height}/${publicId}`;
}

async function call(url: string, init: RequestInit): Promise<Response> {
  return fetch(url, { ...init, signal: AbortSignal.timeout(mediaConfig.requestTimeoutMs) });
}

/** True when the uploaded picture exists in Cloudinary. A network problem is not proof either way, so it counts as "unknown" (null). */
export async function assetExists(publicId: string): Promise<boolean | null> {
  const config = cloudinaryConfig();
  if (!config) return null;
  try {
    const auth = Buffer.from(`${config.apiKey}:${config.apiSecret}`).toString('base64');
    const res = await call(`https://api.cloudinary.com/v1_1/${config.cloudName}/resources/image/upload/${publicId}`, {
      headers: { Authorization: `Basic ${auth}` },
    });
    if (res.status === 404) return false;
    return res.ok ? true : null;
  } catch {
    return null;
  }
}

/**
 * Deletes a picture from Cloudinary. A failure never breaks the request that asked for it (the database is the
 * source of truth); it is only logged, without any credentials.
 */
export async function destroyAsset(publicId: string): Promise<boolean> {
  const config = cloudinaryConfig();
  if (!config) return false;
  try {
    const params = { invalidate: 'true', public_id: publicId, timestamp: String(Math.floor(Date.now() / 1000)) };
    const body = new URLSearchParams({ ...params, api_key: config.apiKey, signature: signParams(params, config.apiSecret) });
    const res = await call(`https://api.cloudinary.com/v1_1/${config.cloudName}/image/destroy`, { method: 'POST', body });
    if (!res.ok) console.error(`Cloudinary destroy failed with status ${res.status}.`);
    return res.ok;
  } catch (err) {
    console.error('Cloudinary destroy failed:', err instanceof Error ? err.name : 'unknown error');
    return false;
  }
}
