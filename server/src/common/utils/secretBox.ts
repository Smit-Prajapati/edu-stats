import crypto from 'node:crypto';
import { env } from '../../config/env';

const key = () => Buffer.from(env.CREDENTIAL_ENCRYPTION_KEY, 'hex');

/**
 * Reversible encryption (AES-256-GCM) for the few secrets the product must show again,
 * i.e. the current passwords a principal may look up. Output: iv.tag.ciphertext (base64url).
 * Never use this for anything that does not have to be read back.
 */
export function encryptSecret(plain: string): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key(), iv);
  const data = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  return [iv, cipher.getAuthTag(), data].map((b) => b.toString('base64url')).join('.');
}

/** Returns null when the value cannot be decrypted (wrong key or tampering). */
export function decryptSecret(token: string): string | null {
  try {
    const [iv, tag, data] = token.split('.').map((p) => Buffer.from(p, 'base64url'));
    if (!iv || !tag || !data) return null;
    const decipher = crypto.createDecipheriv('aes-256-gcm', key(), iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8');
  } catch {
    return null;
  }
}
