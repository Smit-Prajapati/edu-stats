import type { Types } from 'mongoose';
import { AppError } from '../../common/errors/AppError';
import { CounterModel, SchoolModel } from './school.model';

/** Next unit number, zero-padded to 4 digits ("0001", "0002", ...). Atomic across concurrent registrations. */
export async function nextSchoolCode(): Promise<string> {
  const counter = await CounterModel.findOneAndUpdate({ _id: 'school' }, { $inc: { seq: 1 } }, { upsert: true, returnDocument: 'after' });
  return String(counter.seq).padStart(4, '0');
}

/** The school's unit number, assigned on first use for schools created before codes existed. */
export async function ensureSchoolCode(schoolId: string | Types.ObjectId): Promise<string> {
  const school = await SchoolModel.findById(schoolId).select('code').lean();
  if (!school) throw AppError.notFound('School not found.');
  if (school.code) return school.code;
  const code = await nextSchoolCode();
  await SchoolModel.updateOne({ _id: schoolId, code: { $exists: false } }, { code });
  return (await SchoolModel.findById(schoolId).select('code').lean())?.code ?? code;
}
