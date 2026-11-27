import { z } from 'zod';

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
  search: z.string().trim().max(100).optional(),
});

/** Adds `sort` (one of the allowed fields) and `order` to a list query. Fields are an allow-list, never raw user input. */
export const sortQuery = <F extends readonly [string, ...string[]]>(fields: F) =>
  z.object({
    sort: z.enum(fields).optional(),
    order: z.enum(['asc', 'desc']).default('asc'),
  });

/** Mongo sort spec for a validated sort/order pair; `_id` keeps paging stable when values tie. */
export const toMongoSort = (sort: string | undefined, order: 'asc' | 'desc', fallback: string) =>
  ({ [sort ?? fallback]: order === 'desc' ? -1 : 1, _id: 1 }) as Record<string, 1 | -1>;

/** Case-insensitive match on any of the given fields (global search box). */
export const searchAny = (fields: string[], text: string) => ({
  $or: fields.map((f) => ({ [f]: { $regex: escapeRegex(text), $options: 'i' } })),
});

export interface PageMeta {
  page: number;
  pageSize: number;
  total: number;
}

export const skipFor = (page: number, pageSize: number) => (page - 1) * pageSize;

/** Escapes user text so it can be used inside a RegExp safely (search boxes). */
export const escapeRegex = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
