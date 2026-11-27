import { Schema, model, type InferSchemaType } from 'mongoose';

const academicYearSchema = new Schema(
  {
    schoolId: { type: Schema.Types.ObjectId, ref: 'School', required: true },
    name: { type: String, required: true, trim: true },
    startsOn: { type: Date, required: true },
    endsOn: { type: Date, required: true },
    isCurrent: { type: Boolean, default: false },
  },
  { timestamps: true },
);

academicYearSchema.index({ schoolId: 1, name: 1 }, { unique: true });
academicYearSchema.index({ schoolId: 1, isCurrent: 1 });

export type AcademicYearDoc = InferSchemaType<typeof academicYearSchema>;
export const AcademicYearModel = model('AcademicYear', academicYearSchema);
