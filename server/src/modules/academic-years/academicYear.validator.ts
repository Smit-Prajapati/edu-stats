import { z } from 'zod';

export const academicYearSchema = z
  .object({
    name: z.string().trim().min(2).max(40),
    startsOn: z.coerce.date(),
    endsOn: z.coerce.date(),
  })
  .refine((v) => v.endsOn > v.startsOn, { message: 'End date must be after the start date.', path: ['endsOn'] });

export type AcademicYearInput = z.infer<typeof academicYearSchema>;
