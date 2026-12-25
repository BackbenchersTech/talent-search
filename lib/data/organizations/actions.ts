'use server';

import { ORG_CREATION_BLOCKED } from '@/lib/constants/access';
import { getOrgIdBySlug } from '@/lib/auth/getOrgIdBySlug';
import { getOrCreateUserId } from '@/lib/data/users/userData';
import { withMembershipsRepo } from '@/lib/repos/memberships';
import { upsertOrganization } from '@/lib/repos/organizations';
import { getSlugError } from '@/lib/tenancy/slug';
import { auth, clerkClient } from '@clerk/nextjs/server';
import { isClerkAPIResponseError } from '@clerk/nextjs/errors';

export type CreateOrganizationState = {
  errors?: {
    name?: string;
    slug?: string;
  };
  message?: string | null;
  fields?: {
    name?: string;
    slug?: string;
  };
  success?: boolean;
  clerkOrgId?: string;
  slug?: string;
};

export async function createOrganization(
  prevState: CreateOrganizationState,
  formData: FormData,
): Promise<CreateOrganizationState> {
  if (ORG_CREATION_BLOCKED) {
    return { message: 'Creating an organization is not available yet.' };
  }

  const name = formData.get('name')?.toString().trim() ?? '';
  const slug = formData.get('slug')?.toString().trim().toLowerCase() ?? '';
  const fields = { name, slug };

  const errors = {
    name: name ? undefined : 'Please enter a name.',
    slug: getSlugError(slug) ?? undefined,
  };

  if (errors.name || errors.slug) {
    return { errors, message: 'Please correct the errors in the form.', fields };
  }

  const { userId: clerkUserId } = await auth();

  if (!clerkUserId) {
    return { message: 'Please sign in to create an organization.', fields };
  }

  try {
    if (await getOrgIdBySlug(slug)) {
      return {
        errors: { slug: 'That URL is already taken.' },
        message: 'Please correct the errors in the form.',
        fields,
      };
    }

    const client = await clerkClient();
    const organization = await client.organizations.createOrganization({
      name,
      slug,
      createdBy: clerkUserId,
    });

    // The organization.created webhook inserts this row too, but it arrives after the
    // redirect to the tenant home, which would 404 until it lands.
    try {
      const org = await upsertOrganization({
        clerkOrgId: organization.id,
        name,
        slug,
      });
      const userId = await getOrCreateUserId(clerkUserId);

      await withMembershipsRepo(org.id, (repo) => repo.upsert(userId, 'super_admin'));
    } catch (error) {
      console.error('Failed to insert organization and membership rows', error);

      await client.organizations
        .deleteOrganization(organization.id)
        .catch((deleteError) =>
          console.error(
            `Failed to roll back Clerk organization ${organization.id}`,
            deleteError,
          ),
        );

      return { message: 'Failed to create the organization.', fields };
    }

    return { success: true, clerkOrgId: organization.id, slug, fields };
  } catch (error) {
    if (isClerkAPIResponseError(error)) {
      return {
        errors: { slug: error.errors[0]?.longMessage },
        message: 'Failed to create the organization.',
        fields,
      };
    }

    return { message: 'Failed to create the organization.', fields };
  }
}
