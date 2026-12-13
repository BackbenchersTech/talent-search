'use server';

import { getAppContext } from '@/lib/auth/getAppContext';
import { getOrCreateUserId } from '@/lib/data/users/userData';
import { withSharePagesRepo } from '@/lib/repos/sharePages';
import { tenantRoutePattern } from '@/lib/tenancy/paths';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { getShareSlugError } from './shareSlug';
import { createSharePageId } from './shareTransforms';
import { SHARE_TITLE_MAX_LENGTH, ShareAccess } from './shareTypes';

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

export type SharePageResult = {
  errors?: SharePageErrors;
  error?: string;
  /** The URL id of the page that was created. */
  id?: string;
};

const revalidateSharePageRoutes = () => {
  revalidatePath(tenantRoutePattern('/share-pages'), 'page');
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
