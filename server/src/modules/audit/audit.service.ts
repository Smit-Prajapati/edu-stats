import type { Types } from 'mongoose';
import { z } from 'zod';
import { csvQuery } from '../../common/utils/listFilters';
import { skipFor, sortQuery, toMongoSort, type PageMeta } from '../../common/utils/pagination';
import { UserModel } from '../users';
import { AuditModel } from './audit.model';

export interface AuditEntry {
  schoolId: string;
  actorId: string;
  action: string;
  targetType: string;
  targetId: string | Types.ObjectId;
  summary: string;
  reason?: string;
  details?: unknown;
}

/** Writes one audit entry. Callers await it so an action is never done without its record. */
export async function recordAudit(entry: AuditEntry): Promise<void> {
  await AuditModel.create({ ...entry, reason: entry.reason ?? '', details: entry.details ?? null });
}

export const auditListQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(25),
  /** Comma-separated action names such as "results.published". Missing = every action. */
  action: csvQuery(z.string().regex(/^[a-z]+\.[a-z_]+$/)),
  ...sortQuery(['createdAt', 'summary'] as const).shape,
});

export async function listAudit(schoolId: string, { page, pageSize, action, sort, order }: z.infer<typeof auditListQuery>) {
  const filter = { schoolId, ...(action?.length ? { action: { $in: action } } : {}) };
  const orderBy = sort ? toMongoSort(sort, order, 'createdAt') : { createdAt: -1 as const };
  const [rows, total] = await Promise.all([
    AuditModel.find(filter).sort(orderBy).collation({ locale: 'en' }).skip(skipFor(page, pageSize)).limit(pageSize),
    AuditModel.countDocuments(filter),
  ]);
  const actors = await UserModel.find({ _id: { $in: rows.map((r) => r.actorId) } }).select('name');
  const actorName = new Map(actors.map((a) => [a.id as string, a.name]));

  const meta: PageMeta = { page, pageSize, total };
  return {
    data: rows.map((r) => ({
      id: r.id as string,
      action: r.action,
      summary: r.summary,
      reason: r.reason,
      actorName: actorName.get(String(r.actorId)) ?? 'Unknown user',
      createdAt: r.createdAt,
    })),
    meta,
  };
}
