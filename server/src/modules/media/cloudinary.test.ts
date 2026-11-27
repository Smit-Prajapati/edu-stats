import crypto from 'node:crypto';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { env } from '../../config/env';
import { mediaConfig } from '../../config/mediaConfig';
import {
  assetExists,
  belongsToSchool,
  buildSignedUpload,
  cloudinaryConfig,
  destroyAsset,
  isValidPublicId,
  newPublicId,
  photoUrl,
  signParams,
  studentFolder,
} from './cloudinary';

const SCHOOL = '64b000000000000000000001';
const OTHER_SCHOOL = '64b000000000000000000002';
const CONFIG = { cloudName: 'democloud', apiKey: '123456', apiSecret: 'top-secret-value' };

function configure(on: boolean) {
  env.CLOUDINARY_CLOUD_NAME = on ? CONFIG.cloudName : undefined;
  env.CLOUDINARY_API_KEY = on ? CONFIG.apiKey : undefined;
  env.CLOUDINARY_API_SECRET = on ? CONFIG.apiSecret : undefined;
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  configure(false);
});

describe('signParams', () => {
  it('signs the parameters sorted by name, joined with & and followed by the secret (SHA-1)', () => {
    const expected = crypto.createHash('sha1').update('public_id=a/b&timestamp=1700000000' + CONFIG.apiSecret).digest('hex');
    expect(signParams({ timestamp: 1700000000, public_id: 'a/b' }, CONFIG.apiSecret)).toBe(expected);
  });

  it('gives a different signature for a different secret or value', () => {
    const base = signParams({ public_id: 'a', timestamp: '1' }, 'one');
    expect(signParams({ public_id: 'a', timestamp: '1' }, 'two')).not.toBe(base);
    expect(signParams({ public_id: 'b', timestamp: '1' }, 'one')).not.toBe(base);
  });
});

describe('cloudinaryConfig', () => {
  it('is null until all three settings exist (empty strings count as missing)', () => {
    expect(cloudinaryConfig()).toBeNull();
    env.CLOUDINARY_CLOUD_NAME = CONFIG.cloudName;
    env.CLOUDINARY_API_KEY = '';
    env.CLOUDINARY_API_SECRET = CONFIG.apiSecret;
    expect(cloudinaryConfig()).toBeNull();
    configure(true);
    expect(cloudinaryConfig()).toEqual(CONFIG);
  });
});

describe('photo ids', () => {
  const now = Date.UTC(2026, 10, 20, 12, 0, 0);

  it("live inside the school's own folder, built from the constants, and are random each time", () => {
    const id = newPublicId(SCHOOL, now);
    expect(id.startsWith(`${mediaConfig.folderPrefix}/${SCHOOL}/${mediaConfig.studentFolder}/`)).toBe(true);
    expect(id).not.toBe(newPublicId(SCHOOL, now));
    expect(isValidPublicId(SCHOOL, id, now)).toBe(true);
  });

  it('are refused for another school, made-up paths and malformed ids', () => {
    const id = newPublicId(SCHOOL, now);
    expect(isValidPublicId(OTHER_SCHOOL, id, now)).toBe(false);
    expect(isValidPublicId(SCHOOL, `${studentFolder(SCHOOL)}/../${OTHER_SCHOOL}/x`, now)).toBe(false);
    expect(isValidPublicId(SCHOOL, `${studentFolder(SCHOOL)}/1700000000_zzzz`, now)).toBe(false);
    expect(isValidPublicId(SCHOOL, 'some/other/asset', now)).toBe(false);
    expect(isValidPublicId(SCHOOL, `${id}/extra`, now)).toBe(false);
  });

  it('expire after the signature validity window and cannot come from the future', () => {
    const id = newPublicId(SCHOOL, now);
    const window = mediaConfig.signatureValiditySeconds * 1000;
    expect(isValidPublicId(SCHOOL, id, now + window)).toBe(true);
    expect(isValidPublicId(SCHOOL, id, now + window + 1000)).toBe(false);
    expect(isValidPublicId(SCHOOL, newPublicId(SCHOOL, now + 10 * 60_000), now)).toBe(false);
  });

  it("belongsToSchool only accepts the school's own folder", () => {
    expect(belongsToSchool(SCHOOL, `${studentFolder(SCHOOL)}/anything`)).toBe(true);
    expect(belongsToSchool(SCHOOL, `${studentFolder(OTHER_SCHOOL)}/anything`)).toBe(false);
  });
});

describe('buildSignedUpload', () => {
  it('signs exactly the parameters it returns, never exposes the secret, and ties the id to the school folder', () => {
    const now = Date.UTC(2026, 10, 20, 12, 0, 0);
    const upload = buildSignedUpload(CONFIG, SCHOOL, now);

    expect(upload.params).toEqual({
      allowed_formats: mediaConfig.allowedFormats.join(','),
      public_id: upload.publicId,
      timestamp: String(Math.floor(now / 1000)),
    });
    expect(upload.signature).toBe(signParams(upload.params, CONFIG.apiSecret));
    expect(isValidPublicId(SCHOOL, upload.publicId, now)).toBe(true);
    expect(upload.uploadUrl).toBe('https://api.cloudinary.com/v1_1/democloud/image/upload');
    expect(upload.expiresInSeconds).toBe(mediaConfig.signatureValiditySeconds);
    expect(JSON.stringify(upload)).not.toContain(CONFIG.apiSecret);
  });
});

describe('photoUrl', () => {
  it('builds the delivery address from the preset sizes in mediaConfig', () => {
    const { width, height } = mediaConfig.delivery.board;
    expect(photoUrl('edustats/s/students/1_abc', 'board', 'democloud')).toBe(
      `https://res.cloudinary.com/democloud/image/upload/${mediaConfig.deliveryTransformation},w_${width},h_${height}/edustats/s/students/1_abc`,
    );
    expect(photoUrl('x', 'thumb', 'democloud')).toContain(`w_${mediaConfig.delivery.thumb.width},h_${mediaConfig.delivery.thumb.height}`);
  });

  it('is null without a photo or without Cloudinary settings', () => {
    expect(photoUrl(null, 'avatar', 'democloud')).toBeNull();
    expect(photoUrl(undefined, 'avatar', 'democloud')).toBeNull();
    expect(photoUrl('x', 'avatar')).toBeNull(); // nothing configured in this test
    configure(true);
    expect(photoUrl('x', 'avatar')).toContain('democloud');
  });
});

describe('talking to Cloudinary', () => {
  it('destroys a picture with a signed request and treats a failure as non-fatal, without logging the secret', async () => {
    configure(true);
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, status: 200 });
    vi.stubGlobal('fetch', fetchMock);
    expect(await destroyAsset('edustats/s/students/1_abc')).toBe(true);
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe('https://api.cloudinary.com/v1_1/democloud/image/destroy');
    const body = String(init.body);
    expect(body).toContain('public_id=edustats%2Fs%2Fstudents%2F1_abc');
    expect(body).toContain('signature=');
    expect(body).not.toContain(CONFIG.apiSecret);

    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error(`boom ${CONFIG.apiSecret}`)));
    expect(await destroyAsset('x')).toBe(false);
    expect(JSON.stringify(log.mock.calls)).not.toContain(CONFIG.apiSecret);
  });

  it('does nothing when Cloudinary is not set up', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    expect(await destroyAsset('x')).toBe(false);
    expect(await assetExists('x')).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('reports a missing upload as false, an existing one as true, and a network problem as unknown', async () => {
    configure(true);
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 404 }));
    expect(await assetExists('x')).toBe(false);
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, status: 200 }));
    expect(await assetExists('x')).toBe(true);
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
    expect(await assetExists('x')).toBeNull();
  });
});
