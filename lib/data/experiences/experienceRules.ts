import { z } from 'zod';

export const MAX_EXPERIENCE_TITLE_LENGTH = 200;
export const MAX_EXPERIENCE_COMPANY_LENGTH = 200;
export const MAX_EXPERIENCE_DESCRIPTION_LENGTH = 2000;
export const MAX_EXPERIENCE_LOCATION_LENGTH = 200;

const LocationTypeSchema = z.enum(['REMOTE', 'HYBRID', 'ONSITE']);

export const ExperienceSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, { error: 'Please enter a title.' })
    .max(MAX_EXPERIENCE_TITLE_LENGTH, {
      error: `Title must be ${MAX_EXPERIENCE_TITLE_LENGTH} characters or fewer.`,
    }),
  company: z
    .string()
    .trim()
    .min(1, { error: 'Please enter a company.' })
    .max(MAX_EXPERIENCE_COMPANY_LENGTH, {
      error: `Company must be ${MAX_EXPERIENCE_COMPANY_LENGTH} characters or fewer.`,
    }),
  startDate: z.iso.date({ error: 'Please enter a start date.' }),
  endDate: z.iso.date({ error: 'Please enter a valid end date.' }).optional(),
  isCurrent: z.boolean(),
  description: z
    .string()
    .trim()
    .max(MAX_EXPERIENCE_DESCRIPTION_LENGTH, {
      error: `Description must be ${MAX_EXPERIENCE_DESCRIPTION_LENGTH} characters or fewer.`,
    })
    .optional(),
  locationText: z
    .string()
    .trim()
    .max(MAX_EXPERIENCE_LOCATION_LENGTH, {
      error: `Location must be ${MAX_EXPERIENCE_LOCATION_LENGTH} characters or fewer.`,
    })
    .optional(),
  locationType: LocationTypeSchema.optional(),
});

export type ExperienceInput = z.infer<typeof ExperienceSchema>;
export type ExperienceFieldErrors = Partial<Record<keyof ExperienceInput, string>>;

// The DB requires endDate when isCurrent is false, and forbids it when true.
export const reconcileEndDate = (input: ExperienceInput) => {
  if (input.isCurrent) {
    return { ...input, endDate: undefined };
  }

  return input;
};

export const validateExperienceDates = (
  input: ExperienceInput,
): ExperienceFieldErrors => {
  if (!input.isCurrent && !input.endDate) {
    return { endDate: 'Enter an end date, or mark the role as current.' };
  }

  if (input.endDate && input.endDate < input.startDate) {
    return { endDate: 'End date must be after the start date.' };
  }

  return {};
};
