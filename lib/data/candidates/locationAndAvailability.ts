import { tenantRoutePattern } from '@/lib/tenancy/paths';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';

export const LocationAndAvailabilitySchema = z.object({
  city: z.string().trim(),
  state: z.string().trim(),
  country: z.string().trim(),
  openToRelocation: z.boolean().nullable(),
  availableFrom: z.iso.date({ error: 'Please enter a valid date.' }).nullable(),
});

export const AVAILABILITY_IN_USE_ERROR =
  'A published profile needs this date. Unpublish it before clearing the date.';

export const toLocationAndAvailabilityValues = ({
  city,
  state,
  country,
  openToRelocation,
  availableFrom,
}: z.output<typeof LocationAndAvailabilitySchema>) => ({
  // empty string -> null so the columns actually clear in postgres
  city: city || null,
  state: state || null,
  country: country || null,
  openToRelocation,
  availableFrom,
});

export const revalidateLocationAndAvailabilityPages = () => {
  revalidatePath(tenantRoutePattern('/candidates/[id]'), 'page');
  revalidatePath(tenantRoutePattern('/candidates'), 'page');
  revalidatePath(tenantRoutePattern('/candidates/[id]/profiles/[profileId]'), 'page');
  revalidatePath(tenantRoutePattern(), 'page');
};
