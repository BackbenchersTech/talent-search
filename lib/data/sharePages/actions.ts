'use server';

import { getAppContext } from '@/lib/auth/getAppContext';
import { getOrCreateUserId } from '@/lib/data/users/userData';
import { withSharePagesRepo } from '@/lib/repos/sharePages';
import { decodeProfileId } from '@/lib/data/profiles/profileTransforms';
import { tenantRoutePattern } from '@/lib/tenancy/paths';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { getShareSlugError } from './sharePageSlug';
import { createSharePageId, decodeSharePageId } from './sharePageTransforms';
import { SHARE_TITLE_MAX_LENGTH, ShareAccess } from './sharePageTypes';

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
  access: z.enum([ShareAccess.OPEN, ShareAccess.PASSCODE]),
});

export type SharePageInput = z.input<typeof SharePageSchema>;
export type SharePageErrors = Partial<
  Record<keyof SharePageInput, { errors?: string[] }>
>;

const SLUG_TAKEN_ERRORS: SharePageErrors = {
  slug: { errors: ['This address is already taken.'] },
};

const PAGE_NOT_FOUND_ERROR = 'This share page no longer exists.';

export type SharePageResult = {
  errors?: SharePageErrors;
  error?: string;
  /** The URL id of the page that was created. */
  id?: string;
};

const revalidateSharePageRoutes = () => {
  revalidatePath(tenantRoutePattern('/share-pages'), 'page');
  revalidatePath(tenantRoutePattern('/share-pages/[id]'), 'page');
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
      return result.error === 'slug_taken'
        ? { errors: SLUG_TAKEN_ERRORS }
        : { error: PAGE_NOT_FOUND_ERROR };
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
