import { z } from 'zod';
import { objectIdString } from '../../common/utils/mongo';
import { academicYearSchema } from '../academic-years';

const id = (message: string) => z.string().regex(objectIdString, message);

export const promotionSchema = z.object({
  /** The year to start. If a year with this name already exists (and is not the current one) it is used as it is. */
  nextYear: academicYearSchema,
  /** One entry for EVERY class of the current year, so no class is forgotten by accident. */
  classes: z
    .array(
      z.object({
        fromClassId: id('Invalid class.'),
        toName: z.string().trim().min(1, 'Enter the new class name.').max(60).nullable(),
        classTeacherId: id('Choose a class teacher.').optional(),
      }),
    )
    .min(1, 'There are no classes to promote.')
    .max(200),
  /** Students who repeat the class or leave the school, instead of what their class does. */
  exceptions: z
    .array(z.object({ studentUserId: id('Invalid student.'), outcome: z.enum(['repeat', 'leave']) }))
    .max(5000)
    .default([]),
  /** Start the new classes with the subjects and teachers of the old ones (they can be edited after). */
  copySubjects: z.boolean().default(true),
  /** Carry unspent points (the reward balance) into the new year. Leaderboards still start from zero. */
  carryOverPoints: z.boolean().default(true),
});

export type PromotionInput = z.infer<typeof promotionSchema>;
