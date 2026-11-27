import type { HydratedDocument, Types } from 'mongoose';
import { AppError } from '../../common/errors/AppError';
import { isDuplicateKeyError, parseObjectId } from '../../common/utils/mongo';
import { AcademicYearModel, type AcademicYearDoc } from './academicYear.model';
import type { AcademicYearInput } from './academicYear.validator';

export const toAcademicYearDto = (y: HydratedDocument<AcademicYearDoc>) => ({
  id: y.id as string,
  name: y.name,
  startsOn: y.startsOn,
  endsOn: y.endsOn,
  isCurrent: y.isCurrent,
});

export async function listAcademicYears(schoolId: string) {
  const years = await AcademicYearModel.find({ schoolId }).sort({ startsOn: -1 });
  return years.map(toAcademicYearDto);
}

/** The school's current year, or null before one is set up. */
export function findCurrentYear(schoolId: string | Types.ObjectId) {
  return AcademicYearModel.findOne({ schoolId, isCurrent: true });
}

export async function createAcademicYear(schoolId: string | Types.ObjectId, input: AcademicYearInput) {
  const hasCurrent = await AcademicYearModel.exists({ schoolId, isCurrent: true });
  try {
    const year = await AcademicYearModel.create({ ...input, schoolId, isCurrent: !hasCurrent });
    return toAcademicYearDto(year);
  } catch (err) {
    if (isDuplicateKeyError(err)) throw AppError.conflict('An academic year with this name already exists.');
    throw err;
  }
}

export async function makeCurrent(schoolId: string, id: string) {
  const yearId = parseObjectId(id, 'Academic year');
  const year = await AcademicYearModel.findOne({ _id: yearId, schoolId });
  if (!year) throw AppError.notFound('Academic year not found.');
  await AcademicYearModel.updateMany({ schoolId, _id: { $ne: yearId } }, { isCurrent: false });
  year.isCurrent = true;
  await year.save();
  return toAcademicYearDto(year);
}

/** Resolves an explicit year id (verified against the tenant) or falls back to the current year. */
export async function resolveYear(schoolId: string, yearId?: string) {
  const year = yearId
    ? await AcademicYearModel.findOne({ _id: parseObjectId(yearId, 'Academic year'), schoolId })
    : await findCurrentYear(schoolId);
  if (!year) throw AppError.notFound('Academic year not found. Create an academic year first.');
  return year;
}
