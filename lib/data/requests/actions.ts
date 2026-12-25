'use server';

import { getAppContext } from '@/lib/auth/getAppContext';
import { getOrgIdBySlug } from '@/lib/auth/getOrgIdBySlug';
import { decodeProfileId } from '@/lib/data/profiles/profileTransforms';
import { getSharePageForRequest } from '@/lib/data/sharePages/sharePageData';
import { SHARE_SLUG_MAX_LENGTH } from '@/lib/data/sharePages/sharePageTypes';
import { getOrCreateUserId } from '@/lib/data/users/userData';
import { withProfilesRepo } from '@/lib/repos/profiles';
import { withRequestsRepo } from '@/lib/repos/requests';
import { TENANT_HEADER } from '@/lib/tenancy/config';
import { tenantRoutePattern } from '@/lib/tenancy/paths';
import { verifyTurnstileToken } from '@/lib/turnstile/verifyTurnstileToken';
import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { after } from 'next/server';
import { z } from 'zod';
import { notifyRequest } from './notifyRequest';
import {
  getRequestDetails,
  getUnreadCount,
  markRequestAsRead,
  markRequestAsUnread,
} from './requestData';
import { MAX_REQUEST_PROFILES, REQUEST_MAX_LENGTHS, RequestType } from './requestTypes';

const text = (maxLength: number) =>
  z
    .string()
    .trim()
    .max(maxLength, { error: `Please use ${maxLength} characters or fewer.` });

const RequestSchema = z.object({
  profileIds: z.array(z.string()).max(MAX_REQUEST_PROFILES).optional(),
  sharePageSlug: z.string().max(SHARE_SLUG_MAX_LENGTH).optional(),
  name: text(REQUEST_MAX_LENGTHS.name).min(1, { error: 'Please enter your name.' }),
  email: text(REQUEST_MAX_LENGTHS.email)
    .min(1, { error: 'Please enter your email address.' })
    .pipe(z.email({ error: 'Please enter a valid email address.' })),
  company: text(REQUEST_MAX_LENGTHS.company),
  note: text(REQUEST_MAX_LENGTHS.note),
  // hidden from people, so only a bot fills it in
  hpField: z.string(),
  // empty until the widget has finished its check
  turnstileToken: z.string().max(2048),
});

export type RequestInput = z.input<typeof RequestSchema>;
export type CreateRequestResult = {
  errors?: Partial<Record<keyof RequestInput, { errors?: string[] }>>;
  error?: string;
  // profiles that couldn't be found (deleted, or not in this agency), so weren't included
  unavailableCount?: number;
};

// Public: anyone on the agency's page can call this. The org comes from the tenant
// being visited, with no membership check.
export async function createRequest(input: RequestInput): Promise<CreateRequestResult> {
  const requestHeaders = await headers();
  const tenant = requestHeaders.get(TENANT_HEADER);
  const orgId = tenant ? await getOrgIdBySlug(tenant) : null;
  if (!tenant || !orgId) {
    notFound();
  }

  // A page the visitor can't open is left off rather than refused, so a request never
  // shows whether a page exists.
  const slug = RequestSchema.pick({ sharePageSlug: true }).safeParse(input).data
    ?.sharePageSlug;
  const sharePage = slug ? await getSharePageForRequest(orgId, slug) : undefined;

  const validatedFields = RequestSchema.safeParse(input);
  if (!validatedFields.success) {
    return { errors: z.treeifyError(validatedFields.error).properties || {} };
  }

  const {
    profileIds: profileUrlIds = [],
    name,
    email,
    company,
    note,
    hpField,
    turnstileToken,
  } = validatedFields.data;

  // a bot gets the same answer as a person, so it can't tell it was dropped
  if (hpField) return {};

  if (!(await verifyTurnstileToken(turnstileToken))) {
    return {
      error: 'We couldn’t confirm you’re not a bot. Wait for the check, then try again.',
    };
  }

  // no profile means "Contact us"
  const requestedIds = new Set(profileUrlIds);
  const decodedIds = [...requestedIds]
    .map(decodeProfileId)
    .filter((id): id is string => !!id);

  try {
    // The status doesn't matter: a profile unpublished since the visitor picked it is
    // still what they asked about. Only ids that can't be found are left out.
    const profileIds = await withProfilesRepo(orgId, (repo) =>
      repo.getExistingIds([...new Set(decodedIds)]),
    );
    const unavailableCount = requestedIds.size - profileIds.length;

    await withRequestsRepo(orgId, (repo) =>
      repo.create({
        type:
          requestedIds.size > 0 ? RequestType.INTERVIEW_REQUEST : RequestType.CONTACT_US,
        name,
        email,
        company: company || null,
        note: note || null,
        sharePageId: sharePage?.sharePageId ?? null,
        recipientId: sharePage?.recipient?.id ?? null,
        profileIds,
      }),
    );

    // After the response, so the visitor doesn't wait for the lookups and the send.
    after(() =>
      notifyRequest({
        orgId,
        tenant,
        host: requestHeaders.get('host') ?? 'localhost',
        visitor: { name, email, company: company || null, note: note || null },
        profileIds,
        sharePageId: sharePage?.sharePageId ?? null,
        unavailableCount,
      }),
    );

    return unavailableCount > 0 ? { unavailableCount } : {};
  } catch {
    return { error: 'Failed to send your request. Please try again.' };
  }
}

export async function loadRequestDetails(requestUrlId: string) {
  const { orgId } = await getAppContext();

  return getRequestDetails(orgId, requestUrlId);
}

export async function loadUnreadCount() {
  const { clerkUserId, orgId } = await getAppContext();
  const userId = await getOrCreateUserId(clerkUserId);

  return getUnreadCount(orgId, userId);
}

export async function markRequestRead(requestUrlId: string) {
  const { clerkUserId, orgId } = await getAppContext();
  const userId = await getOrCreateUserId(clerkUserId);

  if (await markRequestAsRead(orgId, requestUrlId, userId)) {
    revalidatePath(tenantRoutePattern('/inbox'), 'page');
  }
}

export async function markRequestUnread(requestUrlId: string) {
  const { clerkUserId, orgId } = await getAppContext();
  const userId = await getOrCreateUserId(clerkUserId);

  await markRequestAsUnread(orgId, requestUrlId, userId);
  revalidatePath(tenantRoutePattern('/inbox'), 'page');
}
