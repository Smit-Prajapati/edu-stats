import { Schema, model, type InferSchemaType } from 'mongoose';

/**
 * Append-only activity log. There is deliberately no update or delete path anywhere in the app:
 * entries are written by `recordAudit` and only ever read.
 */
const auditSchema = new Schema(
  {
    schoolId: { type: Schema.Types.ObjectId, ref: 'School', required: true },
    actorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    /** Machine-readable, e.g. "results.published", "results.corrected", "credentials.viewed". */
    action: { type: String, required: true },
    targetType: { type: String, required: true },
    targetId: { type: Schema.Types.ObjectId, required: true },
    /** One human-readable line shown in the activity log. */
    summary: { type: String, required: true },
    reason: { type: String, default: '' },
    /** Before/after values or other structured context. */
    details: { type: Schema.Types.Mixed, default: null },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

auditSchema.index({ schoolId: 1, createdAt: -1 });
auditSchema.index({ schoolId: 1, targetType: 1, targetId: 1 });

export type AuditDoc = InferSchemaType<typeof auditSchema>;
export const AuditModel = model('AuditLog', auditSchema);
