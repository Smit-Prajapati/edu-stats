import { Schema, model, type InferSchemaType } from 'mongoose';

export const SCHOOL_STATUSES = ['pending', 'active', 'suspended'] as const;

const schoolSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, trim: true, lowercase: true, unique: true },
    /** Unit number like "0001": identifies the school inside generated usernames. */
    code: { type: String, trim: true },
    status: { type: String, enum: SCHOOL_STATUSES, default: 'pending', required: true },
  },
  { timestamps: true },
);

schoolSchema.index({ code: 1 }, { unique: true, partialFilterExpression: { code: { $type: 'string' } } });

export type SchoolDoc = InferSchemaType<typeof schoolSchema>;
export const SchoolModel = model('School', schoolSchema);

/** Atomic sequences (school unit numbers). */
const counterSchema = new Schema({ _id: { type: String }, seq: { type: Number, default: 0 } });
export const CounterModel = model('Counter', counterSchema);
