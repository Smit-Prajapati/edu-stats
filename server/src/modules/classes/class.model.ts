import { Schema, model, type InferSchemaType } from 'mongoose';

const classSchema = new Schema(
  {
    schoolId: { type: Schema.Types.ObjectId, ref: 'School', required: true },
    academicYearId: { type: Schema.Types.ObjectId, ref: 'AcademicYear', required: true },
    /** Free-form, school-defined: "Grade 8-B", "Standard 10-A"... */
    name: { type: String, required: true, trim: true },
    /** The class's main teacher. Exactly one per class; may be changed. */
    classTeacherId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
);

classSchema.index({ schoolId: 1, academicYearId: 1, name: 1 }, { unique: true });
classSchema.index({ schoolId: 1, classTeacherId: 1 });

export type ClassDoc = InferSchemaType<typeof classSchema>;
export const ClassModel = model('Class', classSchema);

/**
 * Which subject is taught in which class, and by whom. One teacher per subject per class;
 * the same subject can have different teachers in different classes.
 */
const classSubjectSchema = new Schema(
  {
    schoolId: { type: Schema.Types.ObjectId, ref: 'School', required: true },
    academicYearId: { type: Schema.Types.ObjectId, ref: 'AcademicYear', required: true },
    classId: { type: Schema.Types.ObjectId, ref: 'Class', required: true },
    subjectId: { type: Schema.Types.ObjectId, ref: 'Subject', required: true },
    teacherId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
);

classSubjectSchema.index({ classId: 1, subjectId: 1 }, { unique: true });
classSubjectSchema.index({ schoolId: 1, teacherId: 1 });

export type ClassSubjectDoc = InferSchemaType<typeof classSubjectSchema>;
export const ClassSubjectModel = model('ClassSubject', classSubjectSchema);
