import { z } from 'zod';
import { Role } from '../../common/constants/roles';
import { AppError } from '../../common/errors/AppError';
import { parseObjectId } from '../../common/utils/mongo';
import { recordAudit } from '../audit';
import { assetExists, belongsToSchool, buildSignedUpload, cloudinaryConfig, destroyAsset, isValidPublicId, photoUrl } from '../media';
import { UserModel } from '../users';

export const savePhotoSchema = z.object({
  /** The id the server issued with the signed upload. Anything else is refused. */
  publicId: z.string().trim().min(1, 'Upload a photo first.').max(200),
});
export type SavePhotoInput = z.infer<typeof savePhotoSchema>;

const NOT_SET_UP = 'Photo upload is not set up yet. Ask whoever runs the server to add the Cloudinary settings.';

function requireCloudinary() {
  const config = cloudinaryConfig();
  if (!config) throw AppError.notConfigured(NOT_SET_UP);
  return config;
}

async function loadActiveStudent(schoolId: string, studentId: string) {
  const student = await UserModel.findOne({ _id: parseObjectId(studentId, 'Student'), schoolId, role: Role.Student });
  if (!student) throw AppError.notFound('Student not found.');
  if (student.status !== 'active') throw AppError.conflict('Reactivate this student before changing their photo.');
  return student;
}

const result = (publicId: string | null | undefined) => ({ photoUrl: photoUrl(publicId, 'avatar') });

/** Step 1: the browser asks for permission to upload one photo for this student. The secret stays here. */
export async function requestPhotoUpload(schoolId: string, studentId: string) {
  const config = requireCloudinary();
  await loadActiveStudent(schoolId, studentId); // also proves the student belongs to the caller's school
  const { apiKey, cloudName, publicId, params, signature, uploadUrl, expiresInSeconds } = buildSignedUpload(config, schoolId);
  return { cloudName, apiKey, uploadUrl, publicId, params, signature, expiresInSeconds };
}

/** Step 3: the browser has uploaded the picture; keep it on the student and delete the one it replaces. */
export async function savePhoto(schoolId: string, actorId: string, studentId: string, input: SavePhotoInput) {
  requireCloudinary();
  const student = await loadActiveStudent(schoolId, studentId);
  if (!isValidPublicId(schoolId, input.publicId)) {
    throw AppError.validation('That photo upload is not valid or has expired. Please choose the photo again.');
  }
  if ((await assetExists(input.publicId)) === false) {
    throw AppError.validation('The photo was not found. Please upload it again.');
  }

  const previous = student.photoPublicId ?? null;
  student.photoPublicId = input.publicId;
  await student.save();
  if (previous && previous !== input.publicId) await destroyAsset(previous);

  await recordAudit({
    schoolId,
    actorId,
    action: 'student.photo_changed',
    targetType: 'user',
    targetId: student._id,
    summary: `${previous ? 'Changed' : 'Added'} the photo of student ${student.username ?? student.name}`,
  });
  return result(student.photoPublicId);
}

export async function removePhoto(schoolId: string, actorId: string, studentId: string) {
  const student = await loadActiveStudent(schoolId, studentId);
  const previous = student.photoPublicId ?? null;
  if (!previous) return result(null);

  student.photoPublicId = null;
  await student.save();
  // Only ever delete something inside this school's own folder, whatever the database says.
  if (belongsToSchool(schoolId, previous)) await destroyAsset(previous);

  await recordAudit({
    schoolId,
    actorId,
    action: 'student.photo_removed',
    targetType: 'user',
    targetId: student._id,
    summary: `Removed the photo of student ${student.username ?? student.name}`,
  });
  return result(null);
}
