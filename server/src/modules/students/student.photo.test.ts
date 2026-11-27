import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ErrorCode } from '../../common/errors/errorCodes';
import { env } from '../../config/env';
import * as audit from '../audit';
import * as media from '../media';
import { UserModel } from '../users';
import { removePhoto, requestPhotoUpload, savePhoto } from './student.photo';

const SCHOOL = '64b000000000000000000001';
const OTHER_SCHOOL = '64b000000000000000000002';
const STUDENT = '64b000000000000000000010';
const ACTOR = '64b000000000000000000020';

function configure(on: boolean) {
  env.CLOUDINARY_CLOUD_NAME = on ? 'democloud' : undefined;
  env.CLOUDINARY_API_KEY = on ? '123456' : undefined;
  env.CLOUDINARY_API_SECRET = on ? 'top-secret-value' : undefined;
}

// Start every test "not configured", whatever the developer has in server/.env.
beforeEach(() => configure(false));

afterEach(() => {
  vi.restoreAllMocks();
  configure(false);
});

function student(over: Record<string, unknown> = {}) {
  return { _id: STUDENT, id: STUDENT, status: 'active', username: 's.ravi.0001', name: 'Ravi', photoPublicId: null, save: vi.fn(), ...over };
}

describe('requestPhotoUpload', () => {
  it('answers "not set up yet" (503) while Cloudinary is not configured, and looks nothing up', async () => {
    const find = vi.spyOn(UserModel, 'findOne');
    await expect(requestPhotoUpload(SCHOOL, STUDENT)).rejects.toMatchObject({ statusCode: 503, code: ErrorCode.NotConfigured });
    expect(find).not.toHaveBeenCalled();
  });

  it("only signs for a student of the caller's own school", async () => {
    configure(true);
    const find = vi.spyOn(UserModel, 'findOne').mockResolvedValue(null as never);
    await expect(requestPhotoUpload(SCHOOL, STUDENT)).rejects.toMatchObject({ code: ErrorCode.NotFound });
    expect(find.mock.calls[0]![0]).toMatchObject({ schoolId: SCHOOL, role: 'student' });
  });

  it('returns a signature scoped to the school folder and never the secret', async () => {
    configure(true);
    vi.spyOn(UserModel, 'findOne').mockResolvedValue(student() as never);
    const out = await requestPhotoUpload(SCHOOL, STUDENT);
    expect(media.isValidPublicId(SCHOOL, out.publicId)).toBe(true);
    expect(media.isValidPublicId(OTHER_SCHOOL, out.publicId)).toBe(false);
    expect(out.params.public_id).toBe(out.publicId);
    expect(JSON.stringify(out)).not.toContain('top-secret-value');
  });
});

describe('savePhoto', () => {
  const validId = () => media.newPublicId(SCHOOL);

  it("refuses an id outside the school's folder, an expired id and made-up ids, and changes nothing", async () => {
    configure(true);
    const doc = student();
    vi.spyOn(UserModel, 'findOne').mockResolvedValue(doc as never);
    for (const publicId of [media.newPublicId(OTHER_SCHOOL), media.newPublicId(SCHOOL, Date.now() - 3 * 60 * 60 * 1000), 'edustats/anything']) {
      await expect(savePhoto(SCHOOL, ACTOR, STUDENT, { publicId })).rejects.toMatchObject({ code: ErrorCode.Validation });
    }
    expect(doc.save).not.toHaveBeenCalled();
  });

  it('refuses a photo that was never uploaded', async () => {
    configure(true);
    vi.spyOn(UserModel, 'findOne').mockResolvedValue(student() as never);
    vi.spyOn(media, 'assetExists').mockResolvedValue(false);
    await expect(savePhoto(SCHOOL, ACTOR, STUDENT, { publicId: validId() })).rejects.toMatchObject({ code: ErrorCode.Validation });
  });

  it('stores the id, deletes the replaced picture, audits it, and returns only a url', async () => {
    configure(true);
    const previous = media.newPublicId(SCHOOL, Date.now() - 86_400_000);
    const doc = student({ photoPublicId: previous });
    vi.spyOn(UserModel, 'findOne').mockResolvedValue(doc as never);
    vi.spyOn(media, 'assetExists').mockResolvedValue(true);
    const destroy = vi.spyOn(media, 'destroyAsset').mockResolvedValue(true);
    const record = vi.spyOn(audit, 'recordAudit').mockResolvedValue(undefined);

    const id = validId();
    const out = await savePhoto(SCHOOL, ACTOR, STUDENT, { publicId: id });

    expect(doc.photoPublicId).toBe(id);
    expect(doc.save).toHaveBeenCalled();
    expect(destroy).toHaveBeenCalledWith(previous);
    expect(record).toHaveBeenCalledWith(expect.objectContaining({ schoolId: SCHOOL, action: 'student.photo_changed' }));
    expect(out.photoUrl).toContain('democloud');
    expect(Object.keys(out)).toEqual(['photoUrl']); // the id itself is never a field of the answer
  });

  it('does not fail when deleting the old picture fails', async () => {
    configure(true);
    vi.spyOn(UserModel, 'findOne').mockResolvedValue(student({ photoPublicId: media.newPublicId(SCHOOL, Date.now() - 86_400_000) }) as never);
    vi.spyOn(media, 'assetExists').mockResolvedValue(true);
    vi.spyOn(media, 'destroyAsset').mockResolvedValue(false);
    vi.spyOn(audit, 'recordAudit').mockResolvedValue(undefined);
    await expect(savePhoto(SCHOOL, ACTOR, STUDENT, { publicId: validId() })).resolves.toBeTruthy();
  });

  it('will not change the photo of an inactive student', async () => {
    configure(true);
    vi.spyOn(UserModel, 'findOne').mockResolvedValue(student({ status: 'inactive' }) as never);
    await expect(savePhoto(SCHOOL, ACTOR, STUDENT, { publicId: validId() })).rejects.toMatchObject({ code: ErrorCode.Conflict });
  });
});

describe('removePhoto', () => {
  it('clears the id, deletes the picture and audits it', async () => {
    configure(true);
    const id = media.newPublicId(SCHOOL);
    const doc = student({ photoPublicId: id });
    vi.spyOn(UserModel, 'findOne').mockResolvedValue(doc as never);
    const destroy = vi.spyOn(media, 'destroyAsset').mockResolvedValue(true);
    const record = vi.spyOn(audit, 'recordAudit').mockResolvedValue(undefined);
    const out = await removePhoto(SCHOOL, ACTOR, STUDENT);
    expect(doc.photoPublicId).toBeNull();
    expect(destroy).toHaveBeenCalledWith(id);
    expect(record).toHaveBeenCalledWith(expect.objectContaining({ action: 'student.photo_removed' }));
    expect(out).toEqual({ photoUrl: null });
  });

  it("never deletes anything outside the school's folder", async () => {
    configure(true);
    vi.spyOn(UserModel, 'findOne').mockResolvedValue(student({ photoPublicId: media.newPublicId(OTHER_SCHOOL) }) as never);
    const destroy = vi.spyOn(media, 'destroyAsset').mockResolvedValue(true);
    vi.spyOn(audit, 'recordAudit').mockResolvedValue(undefined);
    await removePhoto(SCHOOL, ACTOR, STUDENT);
    expect(destroy).not.toHaveBeenCalled();
  });

  it('does nothing for a student without a photo', async () => {
    configure(true);
    const doc = student();
    vi.spyOn(UserModel, 'findOne').mockResolvedValue(doc as never);
    const record = vi.spyOn(audit, 'recordAudit').mockResolvedValue(undefined);
    expect(await removePhoto(SCHOOL, ACTOR, STUDENT)).toEqual({ photoUrl: null });
    expect(doc.save).not.toHaveBeenCalled();
    expect(record).not.toHaveBeenCalled();
  });
});
