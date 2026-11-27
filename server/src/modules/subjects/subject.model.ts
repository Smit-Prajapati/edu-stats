import { Schema, model, type InferSchemaType } from 'mongoose';

const subjectSchema = new Schema(
  {
    schoolId: { type: Schema.Types.ObjectId, ref: 'School', required: true },
    name: { type: String, required: true, trim: true },
    code: { type: String, trim: true, uppercase: true, default: '' },
  },
  { timestamps: true },
);

subjectSchema.index({ schoolId: 1, name: 1 }, { unique: true });

export type SubjectDoc = InferSchemaType<typeof subjectSchema>;
export const SubjectModel = model('Subject', subjectSchema);
