'use server';

import { getAppContext } from '@/lib/auth/getAppContext';
import { getOrgIdBySlug } from '@/lib/auth/getOrgIdBySlug';
import { getOrCreateUserId } from '@/lib/data/users/userData';
import { withSharePageDecisionsRepo } from '@/lib/repos/sharePageDecisions';
import { withSharePageRecipientsRepo } from '@/lib/repos/sharePageRecipients';
import { withSharePagesRepo } from '@/lib/repos/sharePages';
import { withRequestsRepo } from '@/lib/repos/requests';
import { decodeProfileId } from '@/lib/data/profiles/profileTransforms';
import { ShortlistProfile } from '@/lib/data/profiles/profileTypes';
import {
  MAX_REQUEST_PROFILES,
  REQUEST_MAX_LENGTHS,
  RequestType,
  ReviewOutcome,
} from '@/lib/data/requests/requestTypes';
import { TENANT_HEADER } from '@/lib/tenancy/config';
import { tenantRoutePattern } from '@/lib/tenancy/paths';
import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { z } from 'zod';
import { isPasscodeMatch } from './passcode';
import { grantAccess } from './sharePageAccess';
import { getShareSlugError } from './sharePageSlug';
import {
  getReviewingRecipient,
  getSharePageForRequest,
  getSharePagesForProfile,
  getSharePageView,
  searchSelectableProfiles,
} from './sharePageData';
import {
  createSharePageId,
  decodeRecipientId,
  decodeSharePageId,
} from './sharePageTransforms';
import {
  CreatedSharePage,
  ProfileSharePage,
  SelectableSharePageProfilesPage,
  MAX_SHARE_PAGE_PROFILES,
  PASSCODE_INPUT_MAX_LENGTH,
  RecipientDecision,
  SHARE_SLUG_MAX_LENGTH,
  SHARE_TITLE_MAX_LENGTH,
  ShareAccess,
  SharePageStatus,
} from './sharePageTypes';

const SharePageSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, { error: 'Please enter a page name.' })
    .max(SHARE_TITLE_MAX_LENGTH, {
      error: `Page name must be ${SHARE_TITLE_MAX_LENGTH} characters or fewer.`,
    }),
  slug: z
    .string()
    .trim()
    .refine((slug) => !getShareSlugError(slug), {
      error: ({ input }) => getShareSlugError(String(input)) ?? 'Invalid address.',
    }),
  showCandidateNames: z.boolean(),
  access: z.enum([ShareAccess.OPEN, ShareAccess.PRIVATE]),
});

export type SharePageInput = z.input<typeof SharePageSchema>;
export type SharePageErrors = Partial<
  Record<keyof SharePageInput, { errors?: string[] }>
>;

// The limits are the request form's: a recipient's details are copied onto the requests
// they send, so they have to fit there.
const RecipientSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, { error: 'Please enter a name.' })
    .max(REQUEST_MAX_LENGTHS.name, {
      error: `Name must be ${REQUEST_MAX_LENGTHS.name} characters or fewer.`,
    }),
  email: z
    .string()
    .trim()
    .min(1, { error: 'Please enter an email address.' })
    .max(REQUEST_MAX_LENGTHS.email, {
      error: `Email must be ${REQUEST_MAX_LENGTHS.email} characters or fewer.`,
    })
    .pipe(z.email({ error: 'Please enter a valid email address.' })),
});

export type SharePageRecipientInput = z.input<typeof RecipientSchema>;
export type SharePageRecipientResult = {
  errors?: Partial<Record<keyof SharePageRecipientInput, { errors?: string[] }>>;
  error?: string;
};

const UnlockSchema = z.object({
  slug: z.string().max(SHARE_SLUG_MAX_LENGTH),
  passcode: z.string().max(PASSCODE_INPUT_MAX_LENGTH),
});

const ShortlistLoadSchema = z.object({
  slug: z.string().max(SHARE_SLUG_MAX_LENGTH),
  profileUrlIds: z.array(z.string()).max(MAX_REQUEST_PROFILES),
});

export type UnlockSharePageResult = { error?: string };

const SLUG_TAKEN_ERRORS: SharePageErrors = {
  slug: { errors: ['This address is already taken.'] },
};

const PAGE_NOT_FOUND_ERROR = 'This share page no longer exists.';

const HAS_RECIPIENTS_ERROR = "Remove this page's recipients to make it open.";

const NOT_PRIVATE_ERROR = 'Only a private page can have recipients.';

const PROFILE_NOT_FOUND_ERROR = 'This profile no longer exists.';

const WRONG_PASSCODE_ERROR = 'Incorrect passcode. Check it and try again.';

export type SharePageResult = {
  errors?: SharePageErrors;
  error?: string;
  /** The URL id of the page that was created. */
  id?: string;
};

export type CreateSharePageForProfileResult = SharePageResult & {
  page?: CreatedSharePage;
};

const revalidateSharePageRoutes = () => {
  revalidatePath(tenantRoutePattern('/share-pages'), 'page');
  revalidatePath(tenantRoutePattern('/share-pages/[id]'), 'page');
  // the profile page counts the share pages a profile is on before it asks to unpublish
  revalidatePath(tenantRoutePattern('/candidates/[id]/profiles/[profileId]'), 'page');
};

export async function createSharePage(input: SharePageInput): Promise<SharePageResult> {
  const validatedFields = SharePageSchema.safeParse(input);
  if (!validatedFields.success) {
    return { errors: z.treeifyError(validatedFields.error).properties || {} };
  }

  const { clerkUserId, orgId } = await getAppContext();

  try {
    const userId = await getOrCreateUserId(clerkUserId);
    const result = await withSharePagesRepo(orgId, (repo) =>
      repo.create({ ...validatedFields.data, userId }),
    );

    if ('error' in result) {
      return { errors: SLUG_TAKEN_ERRORS };
    }

    revalidateSharePageRoutes();

    return { id: createSharePageId(result.page.id) };
  } catch {
    return { error: 'Database error: Failed to create the share page.' };
  }
}

export async function createSharePageForProfile(
  input: SharePageInput,
  profileUrlId: string,
): Promise<CreateSharePageForProfileResult> {
  const validatedFields = SharePageSchema.safeParse(input);
  if (!validatedFields.success) {
    return { errors: z.treeifyError(validatedFields.error).properties || {} };
  }

  const profileId = decodeProfileId(profileUrlId);
  if (!profileId) {
    return { error: PROFILE_NOT_FOUND_ERROR };
  }

  const { clerkUserId, orgId } = await getAppContext();

  try {
    const userId = await getOrCreateUserId(clerkUserId);
    const result = await withSharePagesRepo(orgId, (repo) =>
      repo.createWithProfile({ ...validatedFields.data, userId, profileId }),
    );

    if ('error' in result) {
      return result.error === 'slug_taken'
        ? { errors: SLUG_TAKEN_ERRORS }
        : { error: 'Only a published profile can be shared.' };
    }

    revalidateSharePageRoutes();

    const id = createSharePageId(result.page.id);

    return {
      id,
      page: {
        id,
        slug: result.page.slug,
        passcode: result.page.passcode ?? undefined,
      },
    };
  } catch {
    return { error: 'Database error: Failed to create the share page.' };
  }
}

export async function updateSharePage(
  sharePageUrlId: string,
  input: SharePageInput,
): Promise<SharePageResult> {
  const validatedFields = SharePageSchema.safeParse(input);
  if (!validatedFields.success) {
    return { errors: z.treeifyError(validatedFields.error).properties || {} };
  }

  const sharePageId = decodeSharePageId(sharePageUrlId);
  if (!sharePageId) {
    return { error: PAGE_NOT_FOUND_ERROR };
  }

  const { orgId } = await getAppContext();

  try {
    const result = await withSharePagesRepo(orgId, (repo) =>
      repo.update(sharePageId, validatedFields.data),
    );

    if ('error' in result) {
      if (result.error === 'slug_taken') return { errors: SLUG_TAKEN_ERRORS };
      if (result.error === 'has_recipients') return { error: HAS_RECIPIENTS_ERROR };

      return { error: PAGE_NOT_FOUND_ERROR };
    }
  } catch {
    return { error: 'Database error: Failed to update the share page.' };
  }

  revalidateSharePageRoutes();

  return {};
}

export async function regenerateSharePagePasscode(
  sharePageUrlId: string,
): Promise<{ error?: string }> {
  const sharePageId = decodeSharePageId(sharePageUrlId);
  if (!sharePageId) {
    return { error: PAGE_NOT_FOUND_ERROR };
  }

  const { orgId } = await getAppContext();

  try {
    const page = await withSharePagesRepo(orgId, (repo) =>
      repo.regeneratePasscode(sharePageId),
    );

    if (!page) {
      return { error: 'This share page no longer uses a passcode.' };
    }
  } catch {
    return { error: 'Database error: Failed to regenerate the passcode.' };
  }

  revalidateSharePageRoutes();

  return {};
}

export async function publishSharePage(
  sharePageUrlId: string,
): Promise<{ error?: string }> {
  const sharePageId = decodeSharePageId(sharePageUrlId);
  if (!sharePageId) {
    return { error: PAGE_NOT_FOUND_ERROR };
  }

  const { orgId } = await getAppContext();

  try {
    const result = await withSharePagesRepo(orgId, (repo) => repo.publish(sharePageId));

    if ('error' in result) {
      return {
        error:
          result.error === 'no_profiles'
            ? 'Add a profile to this page before publishing it.'
            : PAGE_NOT_FOUND_ERROR,
      };
    }
  } catch {
    return { error: 'Database error: Failed to publish the share page.' };
  }

  revalidateSharePageRoutes();

  return {};
}

export async function unpublishSharePage(
  sharePageUrlId: string,
): Promise<{ error?: string }> {
  const sharePageId = decodeSharePageId(sharePageUrlId);
  if (!sharePageId) {
    return { error: PAGE_NOT_FOUND_ERROR };
  }

  const { orgId } = await getAppContext();

  try {
    const result = await withSharePagesRepo(orgId, (repo) => repo.unpublish(sharePageId));

    if ('error' in result) {
      return { error: PAGE_NOT_FOUND_ERROR };
    }
  } catch {
    return { error: 'Database error: Failed to unpublish the share page.' };
  }

  revalidateSharePageRoutes();

  return {};
}

export async function deleteSharePage(
  sharePageUrlId: string,
): Promise<{ error?: string }> {
  const sharePageId = decodeSharePageId(sharePageUrlId);
  if (!sharePageId) {
    return { error: PAGE_NOT_FOUND_ERROR };
  }

  const { orgId } = await getAppContext();

  try {
    await withSharePagesRepo(orgId, (repo) => repo.delete(sharePageId));
  } catch {
    return { error: 'Database error: Failed to delete the share page.' };
  }

  revalidateSharePageRoutes();

  return {};
}

export async function searchSharePageProfiles(
  sharePageUrlId: string,
  search: string,
  offset: number,
): Promise<SelectableSharePageProfilesPage | { error: string }> {
  const { orgId } = await getAppContext();

  try {
    const page = await searchSelectableProfiles(orgId, sharePageUrlId, {
      search,
      offset: Math.max(0, Math.trunc(offset) || 0),
    });

    return page ?? { error: PAGE_NOT_FOUND_ERROR };
  } catch {
    return { error: 'Database error: Failed to load the profiles.' };
  }
}

export async function loadProfileSharePages(
  profileUrlId: string,
): Promise<ProfileSharePage[] | { error: string }> {
  const profileId = decodeProfileId(profileUrlId);
  if (!profileId) {
    return { error: PROFILE_NOT_FOUND_ERROR };
  }

  const { orgId } = await getAppContext();

  try {
    return await getSharePagesForProfile(orgId, profileId);
  } catch {
    return { error: 'Database error: Failed to load the share pages.' };
  }
}

export async function updateSharePageProfiles(
  sharePageUrlId: string,
  { add, remove }: { add: string[]; remove: string[] },
): Promise<{ added: number; removed: number; skipped: number } | { error: string }> {
  const sharePageId = decodeSharePageId(sharePageUrlId);
  if (!sharePageId) {
    return { error: PAGE_NOT_FOUND_ERROR };
  }

  // anything over the page limit is refused whatever it contains, so the rest is not read
  const requested = add.slice(0, MAX_SHARE_PAGE_PROFILES + 1);
  const addIds = requested
    .map(decodeProfileId)
    .filter((profileId): profileId is string => !!profileId);
  const removeIds = remove
    .slice(0, MAX_SHARE_PAGE_PROFILES)
    .map(decodeProfileId)
    .filter((profileId): profileId is string => !!profileId);

  const { orgId } = await getAppContext();

  try {
    const result = await withSharePagesRepo(orgId, (repo) =>
      repo.updateProfiles(sharePageId, { add: addIds, remove: removeIds }),
    );

    if ('error' in result) {
      return {
        error:
          result.error === 'limit'
            ? `A share page can have at most ${MAX_SHARE_PAGE_PROFILES} profiles.`
            : PAGE_NOT_FOUND_ERROR,
      };
    }

    revalidateSharePageRoutes();

    return {
      added: result.added,
      removed: result.removed,
      skipped: result.skipped + (requested.length - addIds.length),
    };
  } catch {
    return { error: 'Database error: Failed to update the profiles.' };
  }
}

export async function removeSharePageProfile(
  sharePageUrlId: string,
  profileUrlId: string,
): Promise<{ error?: string }> {
  const sharePageId = decodeSharePageId(sharePageUrlId);
  const profileId = decodeProfileId(profileUrlId);
  if (!sharePageId || !profileId) {
    return { error: PAGE_NOT_FOUND_ERROR };
  }

  const { orgId } = await getAppContext();

  try {
    await withSharePagesRepo(orgId, (repo) => repo.removeProfile(sharePageId, profileId));
  } catch {
    return { error: 'Database error: Failed to remove the profile from the page.' };
  }

  revalidateSharePageRoutes();

  return {};
}

export async function addSharePageRecipient(
  sharePageUrlId: string,
  input: SharePageRecipientInput,
): Promise<SharePageRecipientResult> {
  const validatedFields = RecipientSchema.safeParse(input);
  if (!validatedFields.success) {
    return { errors: z.treeifyError(validatedFields.error).properties || {} };
  }

  const sharePageId = decodeSharePageId(sharePageUrlId);
  if (!sharePageId) {
    return { error: PAGE_NOT_FOUND_ERROR };
  }

  const { clerkUserId, orgId } = await getAppContext();

  try {
    const page = await withSharePagesRepo(orgId, (repo) => repo.getById(sharePageId));
    if (!page) {
      return { error: PAGE_NOT_FOUND_ERROR };
    }
    if (page.access !== ShareAccess.PRIVATE) {
      return { error: NOT_PRIVATE_ERROR };
    }

    const userId = await getOrCreateUserId(clerkUserId);
    const result = await withSharePageRecipientsRepo(orgId, (repo) =>
      repo.create({ ...validatedFields.data, userId, sharePageId }),
    );

    if ('error' in result) {
      return { errors: { email: { errors: ['This person is already on this page.'] } } };
    }
  } catch {
    return { error: 'Database error: Failed to add the recipient.' };
  }

  revalidateSharePageRoutes();

  return {};
}

export async function removeSharePageRecipient(
  sharePageUrlId: string,
  recipientUrlId: string,
): Promise<{ error?: string }> {
  const sharePageId = decodeSharePageId(sharePageUrlId);
  const recipientId = decodeRecipientId(recipientUrlId);
  if (!sharePageId || !recipientId) {
    return { error: PAGE_NOT_FOUND_ERROR };
  }

  const { orgId } = await getAppContext();

  try {
    await withSharePageRecipientsRepo(orgId, (repo) =>
      repo.remove(sharePageId, recipientId),
    );
  } catch {
    return { error: 'Database error: Failed to remove the recipient.' };
  }

  revalidateSharePageRoutes();

  return {};
}

// Public: anyone on the agency's page can call this. The org comes from the tenant
// being visited, with no membership check. A draft and a missing page get the same
// answer.
export async function unlockSharePage(
  slug: string,
  passcode: string,
): Promise<UnlockSharePageResult> {
  const validatedFields = UnlockSchema.safeParse({ slug, passcode });
  if (!validatedFields.success) {
    return { error: WRONG_PASSCODE_ERROR };
  }

  const tenant = (await headers()).get(TENANT_HEADER);
  const orgId = tenant ? await getOrgIdBySlug(tenant) : null;
  if (!orgId) {
    notFound();
  }

  const page = await withSharePagesRepo(orgId, (repo) =>
    repo.getBySlug(validatedFields.data.slug),
  );

  if (!page || page.status !== SharePageStatus.PUBLISHED) {
    return { error: 'This page is no longer available.' };
  }

  if (page.access === ShareAccess.OPEN) {
    return {};
  }

  if (!page.passcode || !isPasscodeMatch(validatedFields.data.passcode, page.passcode)) {
    return { error: WRONG_PASSCODE_ERROR };
  }

  await grantAccess(page);

  return {};
}

// Public, like unlockSharePage. It answers only while the page shows to this visitor
// (published, and open, the gate cookie, a recipient or a member), and only with
// profiles that are on the page, so a shortlist can't be used to load any other profile.
// Names come back only when the page shows them.
export async function loadSharePageShortlist(
  slug: string,
  profileUrlIds: string[],
): Promise<ShortlistProfile[]> {
  const validatedFields = ShortlistLoadSchema.safeParse({ slug, profileUrlIds });
  if (!validatedFields.success) {
    return [];
  }

  const tenant = (await headers()).get(TENANT_HEADER);
  const orgId = tenant ? await getOrgIdBySlug(tenant) : null;
  if (!orgId) {
    notFound();
  }

  const view = await getSharePageView(orgId, validatedFields.data.slug);
  if (view.kind !== 'page') {
    return [];
  }

  // in the order the visitor shortlisted them
  return [...new Set(validatedFields.data.profileUrlIds)].flatMap((id) => {
    const profile = view.profiles.find((profile) => profile.id === id);
    if (!profile) return [];

    const { title, refCode, candidateName } = profile;

    return { id, title, refCode, candidateName };
  });
}

const DecisionSchema = z.object({
  sharePageSlug: z.string().max(SHARE_SLUG_MAX_LENGTH),
  profileId: z.string(),
  // null takes the decision back
  decision: z.enum([RecipientDecision.SHORTLIST, RecipientDecision.PASS]).nullable(),
});

export type DecisionInput = z.input<typeof DecisionSchema>;

// Public: the recipient comes from their link's cookie, never from an argument.
export async function saveRecipientDecision(
  input: DecisionInput,
): Promise<{ error?: string }> {
  const unavailable = {
    error: 'We couldn’t save that. Reload the page and try again.',
  };

  const tenant = (await headers()).get(TENANT_HEADER);
  const orgId = tenant ? await getOrgIdBySlug(tenant) : null;
  if (!orgId) {
    notFound();
  }

  const parsed = DecisionSchema.safeParse(input);
  if (!parsed.success) return unavailable;

  const { sharePageSlug, decision } = parsed.data;
  const profileId = decodeProfileId(parsed.data.profileId);
  const reviewing = profileId
    ? await getReviewingRecipient(orgId, sharePageSlug)
    : undefined;
  if (!profileId || !reviewing) return unavailable;

  const { sharePageId, recipientId } = reviewing;

  const result = await withSharePageDecisionsRepo(orgId, async (repo) => {
    if (decision) {
      return await repo.save({ recipientId, sharePageId, profileId, decision });
    }

    await repo.remove({ recipientId, profileId });
    return {};
  });

  return 'error' in result ? unavailable : {};
}

const SubmitReviewSchema = z.object({
  sharePageSlug: z.string().max(SHARE_SLUG_MAX_LENGTH),
  outcome: z.enum([
    ReviewOutcome.SHORTLIST,
    ReviewOutcome.SHORTLIST_AND_MORE,
    ReviewOutcome.MORE_CANDIDATES,
  ]),
  note: z.string().trim().max(REQUEST_MAX_LENGTHS.note),
});

export type SubmitReviewInput = z.input<typeof SubmitReviewSchema>;

// Public, like saveRecipientDecision. The shortlist is read from the saved decisions,
// never from the browser.
export async function submitReview(
  input: SubmitReviewInput,
): Promise<{ error?: string }> {
  const unavailable = {
    error: 'We couldn’t send that. Reload the page and try again.',
  };

  const tenant = (await headers()).get(TENANT_HEADER);
  const orgId = tenant ? await getOrgIdBySlug(tenant) : null;
  if (!orgId) {
    notFound();
  }

  const parsed = SubmitReviewSchema.safeParse(input);
  if (!parsed.success) return unavailable;

  const { sharePageSlug, outcome, note } = parsed.data;

  try {
    const sharePage = await getSharePageForRequest(orgId, sharePageSlug);
    const recipient = sharePage?.recipient;
    if (!sharePage || !recipient) return unavailable;

    const decisions = await withSharePageDecisionsRepo(orgId, (repo) =>
      repo.getAllByRecipientId(recipient.id),
    );
    const hasShortlist = decisions.some(
      ({ decision }) => decision === RecipientDecision.SHORTLIST,
    );

    // the choices changed since the dialog showed them, in another tab say
    if ((outcome === ReviewOutcome.MORE_CANDIDATES) === hasShortlist) {
      return unavailable;
    }

    await withRequestsRepo(orgId, (repo) =>
      repo.create({
        type: RequestType.REVIEW,
        name: recipient.name,
        email: recipient.email,
        company: null,
        note: note || null,
        sharePageId: sharePage.sharePageId,
        recipientId: recipient.id,
        reviewOutcome: outcome,
        profileIds: decisions.map(({ profileId }) => profileId),
        decisions: new Map(
          decisions.map(({ profileId, decision }) => [profileId, decision]),
        ),
      }),
    );

    return {};
  } catch {
    return { error: 'We couldn’t send that. Please try again.' };
  }
}
