import { Schema, model, type InferSchemaType } from 'mongoose';

/** Links a student to a class for one academic year. History is kept: rows are never overwritten. */
const enrollmentSchema = new Schema(
  {
    schoolId: { type: Schema.Types.ObjectId, ref: 'School', required: true },
    studentUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    academicYearId: { type: Schema.Types.ObjectId, ref: 'AcademicYear', required: true },
    classId: { type: Schema.Types.ObjectId, ref: 'Class', required: true },
    rollNumber: { type: String, trim: true, default: '' },
    /** Set when the student is deactivated; the row is kept for history. null = currently enrolled. */
    endedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

// One enrollment per student per year.
enrollmentSchema.index({ schoolId: 1, studentUserId: 1, academicYearId: 1 }, { unique: true });
enrollmentSchema.index({ schoolId: 1, academicYearId: 1, classId: 1 });

export type EnrollmentDoc = InferSchemaType<typeof enrollmentSchema>;
export const EnrollmentModel = model('StudentEnrollment', enrollmentSchema);
