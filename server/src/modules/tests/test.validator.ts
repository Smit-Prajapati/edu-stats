import { z } from 'zod';
import { csvQuery } from '../../common/utils/listFilters';
import { objectIdString } from '../../common/utils/mongo';
import { sortQuery } from '../../common/utils/pagination';
import { ENTRY_STATUSES, TEST_TYPES } from './test.model';
import { TEST_FILTER_STATUSES } from './test.pending';

const id = (message: string) => z.string().regex(objectIdString, message);
const marks = z.number().min(0).max(1000).multipleOf(0.01);

export const createTestSchema = z
  .object({
    classId: id('Choose a class.'),
    subjectId: id('Choose a subject.'),
    name: z.string().trim().min(1, 'Enter a test name.').max(100),
    type: z.enum(TEST_TYPES),
    typeLabel: z.string().trim().max(40).optional(),
    date: z.coerce.date(),
    maxMarks: z.number().positive('Maximum marks must be more than 0.').max(1000).multipleOf(0.01),
    description: z.string().trim().max(1000).optional(),
    instructions: z.string().trim().max(2000).optional(),
  })
  .refine((v) => v.type !== 'custom' || Boolean(v.typeLabel), {
    message: 'Name the custom test type.',
    path: ['typeLabel'],
  });

export const updateTestSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  type: z.enum(TEST_TYPES).optional(),
  typeLabel: z.string().trim().max(40).optional(),
  date: z.coerce.date().optional(),
  maxMarks: z.number().positive().max(1000).multipleOf(0.01).optional(),
  description: z.string().trim().max(1000).optional(),
  instructions: z.string().trim().max(2000).optional(),
});

export const testListQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
  /** Comma-separated lists; missing = no restriction. */
  classIds: csvQuery(id('Invalid class.')),
  subjectIds: csvQuery(id('Invalid subject.')),
  /** `pending` = marks pending: a draft whose date has passed (a display state, see test.pending.ts). */
  status: csvQuery(z.enum(TEST_FILTER_STATUSES)),
  /** Teachers only: `mine` = tests of subjects they teach, `others` = the other teachers' tests they may see (their class's). */
  owner: z.enum(['mine', 'others']).optional(),
  ...sortQuery(['name', 'date', 'maxMarks', 'status'] as const).shape,
});

const entry = z.object({
  studentUserId: id('Invalid student.'),
  /** null clears the entry (back to "not entered"). */
  status: z.enum(ENTRY_STATUSES).nullable(),
  marks: marks.nullable().optional(),
});

export const saveMarksSchema = z.object({
  entries: z.array(entry).min(1).max(500),
  /** Required once the test is published. */
  reason: z.string().trim().max(300).optional(),
});

export type CreateTestInput = z.infer<typeof createTestSchema>;
export type UpdateTestInput = z.infer<typeof updateTestSchema>;
export type TestListQuery = z.infer<typeof testListQuery>;
export type SaveMarksInput = z.infer<typeof saveMarksSchema>;
