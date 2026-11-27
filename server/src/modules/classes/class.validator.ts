import { z } from 'zod';
import { objectIdString } from '../../common/utils/mongo';

const id = (message: string) => z.string().regex(objectIdString, message);

export const classSchema = z.object({
  name: z.string().trim().min(1, 'Enter a class name.').max(60),
  classTeacherId: id('Choose a class teacher.'),
  /** Defaults to the school's current academic year. */
  academicYearId: id('Invalid academic year.').optional(),
});

export const classUpdateSchema = z
  .object({
    name: z.string().trim().min(1).max(60).optional(),
    classTeacherId: id('Choose a class teacher.').optional(),
  })
  .refine((v) => v.name !== undefined || v.classTeacherId !== undefined, { message: 'Nothing to update.' });

export const classListQuery = z.object({
  academicYearId: id('Invalid academic year.').optional(),
});

export const classSubjectSchema = z.object({
  subjectId: id('Choose a subject.'),
  teacherId: id('Choose a teacher.'),
});

export type ClassInput = z.infer<typeof classSchema>;
export type ClassUpdateInput = z.infer<typeof classUpdateSchema>;
export type ClassSubjectInput = z.infer<typeof classSubjectSchema>;
