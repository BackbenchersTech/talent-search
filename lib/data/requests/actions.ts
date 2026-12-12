'use server';

import { getOrgIdBySlug } from '@/lib/auth/getOrgIdBySlug';
import { decodeProfileId } from '@/lib/data/profiles/profileTransforms';
import { ProfileStatus } from '@/lib/data/profiles/profileTypes';
import { withProfilesRepo } from '@/lib/repos/profiles';
import { withRequestsRepo } from '@/lib/repos/requests';
import { TENANT_HEADER } from '@/lib/tenancy/config';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { z } from 'zod';
import { REQUEST_MAX_LENGTHS } from './requestTypes';

const MAX_REQUESTS_PER_HOUR = 35;
const PROFILE_UNAVAILABLE_ERROR = 'This profile is no longer available.';

const text = (maxLength: number) =>
  z
    .string()
    .trim()
    .max(maxLength, { error: `Please use ${maxLength} characters or fewer.` });

const RequestSchema = z.object({
  profileId: z.string().optional(),
  name: text(REQUEST_MAX_LENGTHS.name).min(1, { error: 'Please enter your name.' }),
  email: text(REQUEST_MAX_LENGTHS.email)
    .min(1, { error: 'Please enter your email address.' })
    .pipe(z.email({ error: 'Please enter a valid email address.' })),
  company: text(REQUEST_MAX_LENGTHS.company),
  note: text(REQUEST_MAX_LENGTHS.note),
  // hidden from people, so only a bot fills it in
  hpField: z.string(),
});

export type RequestInput = z.input<typeof RequestSchema>;
export type CreateRequestResult = {
  errors?: Partial<Record<keyof RequestInput, { errors?: string[] }>>;
  error?: string;
};

// Public: anyone on the agency's page can call this. The org comes from the tenant
// being visited, with no membership check.
export async function createRequest(input: RequestInput): Promise<CreateRequestResult> {
  const validatedFields = RequestSchema.safeParse(input);
  if (!validatedFields.success) {
    return { errors: z.treeifyError(validatedFields.error).properties || {} };
  }

  const {
    profileId: profileUrlId,
    name,
    email,
    company,
    note,
    hpField,
  } = validatedFields.data;

  // a bot gets the same answer as a person, so it can't tell it was dropped
  if (hpField) return {};

  const tenant = (await headers()).get(TENANT_HEADER);
  const orgId = tenant ? await getOrgIdBySlug(tenant) : null;
  if (!orgId) {
    notFound();
  }

  // no profile means "Contact us"
  const profileId = profileUrlId ? decodeProfileId(profileUrlId) : null;
  if (profileUrlId && !profileId) {
    return { error: PROFILE_UNAVAILABLE_ERROR };
  }

  try {
    if (profileId) {
      // it may have been unpublished since the visitor opened it
      const profile = await withProfilesRepo(orgId, (repo) =>
        repo.getById(profileId, { status: ProfileStatus.PUBLISHED }),
      );
      if (!profile) {
        return { error: PROFILE_UNAVAILABLE_ERROR };
      }
    }

    const recentCount = await withRequestsRepo(orgId, (repo) => repo.countFromLastHour());
    if (recentCount >= MAX_REQUESTS_PER_HOUR) {
      return { error: 'We can’t take more requests right now. Please try again later.' };
    }

    await withRequestsRepo(orgId, (repo) =>
      repo.create({
        name,
        email,
        company: company || null,
        note: note || null,
        profileIds: profileId ? [profileId] : [],
      }),
    );
  } catch {
    return { error: 'Failed to send your request. Please try again.' };
  }

  return {};
}
