import { Types } from 'mongoose';
import { EnrollmentModel } from './enrollment.model';

/** Student counts per class for one year, as a Map keyed by class id. */
export async function countStudentsByClass(schoolId: string, academicYearId: Types.ObjectId) {
  const rows = await EnrollmentModel.aggregate<{ _id: Types.ObjectId; count: number }>([
    { $match: { schoolId: new Types.ObjectId(schoolId), academicYearId, endedAt: null } },
    { $group: { _id: '$classId', count: { $sum: 1 } } },
  ]);
  return new Map(rows.map((r) => [String(r._id), r.count]));
}
