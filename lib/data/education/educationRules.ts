import { z } from 'zod';

const DegreeSchema = z.enum(['BACHELORS', 'MASTERS']);

export const EducationSchema = z.object({
  school: z
    .string()
    .trim()
    .min(1, { error: 'Please enter a school.' })
    .max(200, { error: 'School must be 200 characters or fewer.' }),
  degree: DegreeSchema,
  fieldOfStudy: z
    .string()
    .trim()
    .min(1, { error: 'Please enter a field of study.' })
    .max(200, { error: 'Field of study must be 200 characters or fewer.' }),
});

export type EducationInput = z.infer<typeof EducationSchema>;
export type EducationFieldErrors = Partial<Record<keyof EducationInput, string>>;
