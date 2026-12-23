'use server';

import { createEarlyAccessRequest } from '@/lib/repos/earlyAccessRequests';
import { verifyTurnstileToken } from '@/lib/turnstile/verifyTurnstileToken';
import { z } from 'zod';
import {
  EARLY_ACCESS_AUDIENCES,
  EARLY_ACCESS_CONSULTANT_COUNTS,
  EARLY_ACCESS_MAX_LENGTHS,
} from './earlyAccessTypes';

const text = (maxLength: number) =>
  z
    .string()
    .trim()
    .max(maxLength, { error: `Please use ${maxLength} characters or fewer.` });

const SEND_FAILED = 'Failed to send your request. Please try again.';

const EarlyAccessSchema = z.object({
  name: text(EARLY_ACCESS_MAX_LENGTHS.name).min(1, { error: 'Please enter your name.' }),
  email: text(EARLY_ACCESS_MAX_LENGTHS.email)
    .min(1, { error: 'Please enter your email address.' })
    .pipe(z.email({ error: 'Please enter a valid email address.' })),
  company: text(EARLY_ACCESS_MAX_LENGTHS.company).min(1, {
    error: 'Please enter your company name.',
  }),
  consultantCount: z
    .string()
    .pipe(z.enum(EARLY_ACCESS_CONSULTANT_COUNTS, { error: 'Please choose one.' })),
  audience: z
    .string()
    .pipe(z.enum(EARLY_ACCESS_AUDIENCES, { error: 'Please choose one.' })),
  // hidden from people, so only a bot fills it in
  hpField: z.string(),
  // empty until the widget has finished its check
  turnstileToken: z.string().max(2048),
});

export type EarlyAccessInput = z.input<typeof EarlyAccessSchema>;
export type EarlyAccessResult = {
  errors?: Partial<Record<keyof EarlyAccessInput, { errors?: string[] }>>;
  error?: string;
};

// Public: anyone can call this. A failed save is shown to the visitor instead of being
// dropped.
export async function requestEarlyAccess(
  input: EarlyAccessInput,
): Promise<EarlyAccessResult> {
  const validatedFields = EarlyAccessSchema.safeParse(input);
  if (!validatedFields.success) {
    return { errors: z.treeifyError(validatedFields.error).properties || {} };
  }

  const { hpField, turnstileToken, ...request } = validatedFields.data;

  // a bot gets the same answer as a person, so it can't tell it was dropped
  if (hpField) return {};

  if (!(await verifyTurnstileToken(turnstileToken))) {
    return {
      error: 'We couldn’t confirm you’re not a bot. Wait for the check, then try again.',
    };
  }

  try {
    await createEarlyAccessRequest(request);
  } catch (error) {
    console.error('Failed to save an early access request', error);
    return { error: SEND_FAILED };
  }

  return {};
}
