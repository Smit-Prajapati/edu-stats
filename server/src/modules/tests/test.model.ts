import { Schema, model, type InferSchemaType } from 'mongoose';

export const TEST_TYPES = ['weekly', 'unit', 'monthly', 'midterm', 'final', 'custom'] as const;
export const TEST_STATUSES = ['draft', 'published'] as const;
export const ENTRY_STATUSES = ['present', 'absent', 'not_evaluated'] as const;

const testSchema = new Schema(
  {
    schoolId: { type: Schema.Types.ObjectId, ref: 'School', required: true },
    academicYearId: { type: Schema.Types.ObjectId, ref: 'AcademicYear', required: true },
    classId: { type: Schema.Types.ObjectId, ref: 'Class', required: true },
    subjectId: { type: Schema.Types.ObjectId, ref: 'Subject', required: true },
    /** The teacher assigned to this subject in this class when the test was created. */
    teacherId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, required: true, trim: true },
    type: { type: String, enum: TEST_TYPES, required: true },
    /** Name of a custom test type when `type` is "custom". */
    typeLabel: { type: String, trim: true, default: '' },
    date: { type: Date, required: true },
    maxMarks: { type: Number, required: true, min: 0.01 },
    description: { type: String, trim: true, default: '' },
    instructions: { type: String, trim: true, default: '' },
    status: { type: String, enum: TEST_STATUSES, default: 'draft', required: true },
    publishedAt: { type: Date, default: null },
    /** The point rules in force when the results were published; later rule changes do not apply to this test. */
    pointsSnapshot: { type: Schema.Types.Mixed, default: null },
  },
  { timestamps: true },
);

testSchema.index({ schoolId: 1, classId: 1, date: -1 });
testSchema.index({ schoolId: 1, teacherId: 1, date: -1 });
testSchema.index({ schoolId: 1, classId: 1, status: 1, date: 1 });

export type TestDoc = InferSchemaType<typeof testSchema>;
export const TestModel = model('Test', testSchema);

/** One row per student per test. A missing row means "not entered yet". */
const resultSchema = new Schema(
  {
    schoolId: { type: Schema.Types.ObjectId, ref: 'School', required: true },
    testId: { type: Schema.Types.ObjectId, ref: 'Test', required: true },
    studentUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    status: { type: String, enum: ENTRY_STATUSES, required: true },
    /** Only for status "present". */
    marks: { type: Number, default: null, min: 0 },
    enteredBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
);

resultSchema.index({ testId: 1, studentUserId: 1 }, { unique: true });
resultSchema.index({ schoolId: 1, studentUserId: 1 });

export type ResultDoc = InferSchemaType<typeof resultSchema>;
export const ResultModel = model('TestResult', resultSchema);
