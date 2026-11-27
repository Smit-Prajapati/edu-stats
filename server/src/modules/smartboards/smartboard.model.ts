import { Schema, model, type InferSchemaType } from 'mongoose';

export const BOARD_SHOW = ['combined', 'perClass', 'both'] as const;
export type BoardShow = (typeof BOARD_SHOW)[number];

/**
 * What one classroom smartboard shows. The sign-in itself is a `users` row with role "display"; whether the board
 * is active is that account's status (one source of truth, so deactivating it blocks sign-in immediately).
 */
const smartboardSchema = new Schema(
  {
    schoolId: { type: Schema.Types.ObjectId, ref: 'School', required: true },
    /** The display account this board signs in with. One board per account. */
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    name: { type: String, required: true, trim: true },
    /** Classes this board may show. Empty = the whole school (every class of the current year). */
    classIds: { type: [Schema.Types.ObjectId], ref: 'Class', default: [] },
    /** combined = one board over all its classes · perClass = one slide per class · both. */
    show: { type: String, enum: BOARD_SHOW, default: 'both', required: true },
    slideSeconds: { type: Number, default: 15, min: 5, max: 120 },
  },
  { timestamps: true },
);
smartboardSchema.index({ schoolId: 1, name: 1 });

export type SmartboardDoc = InferSchemaType<typeof smartboardSchema>;
export const SmartboardModel = model('Smartboard', smartboardSchema);
