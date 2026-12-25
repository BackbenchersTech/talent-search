/* eslint-disable @typescript-eslint/no-explicit-any */
import { POSTGRES_ERROR_CODE } from '@/lib/constants/postgres';
import { getOrCreateUserId } from '@/lib/data/users/userData';
import type { MembershipRole } from '@/lib/db/schema';
import { withMembershipsRepo } from '@/lib/repos/memberships';
import {
  deleteOrganizationByClerkOrgId,
  getOrgIdByClerkOrgId,
  upsertOrganization,
} from '@/lib/repos/organizations';
import {
  deleteUserByClerkUserId,
  getUserIdByClerkUserId,
  upsertUser,
} from '@/lib/repos/users';
import { getSlugError } from '@/lib/tenancy/slug';
import { isClerkAPIResponseError } from '@clerk/nextjs/errors';
import { clerkClient } from '@clerk/nextjs/server';
import { retryPromise } from '../utils/retryPromise';

const isUniqueViolation = (error: unknown) => {
  const e = error as { code?: string; cause?: { code?: string } };

  return (
    e?.code === POSTGRES_ERROR_CODE.UNIQUE_VIOLATION ||
    e?.cause?.code === POSTGRES_ERROR_CODE.UNIQUE_VIOLATION
  );
};

const mapClerkRole = (clerkRole: string): MembershipRole => {
  if (clerkRole === 'org:admin') return 'super_admin';
  if (clerkRole === 'org:member') return 'sdr';

  console.warn(`Unknown Clerk role "${clerkRole}", defaulting to sdr`);
  return 'sdr';
};

const handleUserCreated = async (data: any) => {
  const email = data.email_addresses?.[0]?.email_address ?? null;
  const name = `${data.first_name ?? ''} ${data.last_name ?? ''}`.trim();

  if (!email) {
    throw new Error('No email address');
  }

  await upsertUser({ clerkUserId: data.id, email, name });
};

const handleUserDeleted = async (data: any) => {
  await deleteUserByClerkUserId(data.id);
};

const isOrganizationGone = async (clerkOrgId: string) => {
  try {
    const client = await clerkClient();
    await client.organizations.getOrganization({ organizationId: clerkOrgId });

    return false;
  } catch (error) {
    if (isClerkAPIResponseError(error) && error.status === 404) return true;

    throw error;
  }
};

// A reserved or taken slug can't be retried into validity, so it's logged and skipped
// instead of failing the webhook; the tenant keeps its previous slug.
// Returns false when the organization no longer exists in Clerk: the create-org action
// deletes an organization it fails to save, and its created events can still arrive
// afterwards (or be retried), which would otherwise write a row for a deleted org.
const handleOrganizationUpserted = async (data: any): Promise<boolean> => {
  if (await isOrganizationGone(data.id)) {
    await deleteOrganizationByClerkOrgId(data.id);
    return false;
  }

  const slugError = getSlugError(data.slug);

  if (slugError) {
    console.error(`Skipping organization ${data.id}: slug "${data.slug}": ${slugError}`);
    return true;
  }

  try {
    await upsertOrganization({ clerkOrgId: data.id, name: data.name, slug: data.slug });
  } catch (error) {
    if (!isUniqueViolation(error)) throw error;

    console.error(
      `Skipping organization ${data.id}: slug "${data.slug}" is already taken`,
    );
  }

  return true;
};

const handleOrganizationDeleted = async (data: any) => {
  await deleteOrganizationByClerkOrgId(data.id);
};

export const saveMembership = async ({
  clerkUserId,
  clerkOrg,
  clerkRole,
}: {
  clerkUserId: string;
  clerkOrg: { id: string; name: string; slug: string | null };
  clerkRole: string;
}) => {
  const clerkOrgId = clerkOrg.id;

  // Clerk fires this event alongside organization.created, in no guaranteed order.
  const organizationExists = await handleOrganizationUpserted({
    id: clerkOrgId,
    name: clerkOrg.name,
    slug: clerkOrg.slug,
  });

  if (!organizationExists) return;

  const userId = await getOrCreateUserId(clerkUserId);

  // get internal organizationID
  const orgId = await getOrgIdByClerkOrgId(clerkOrgId);

  if (!orgId) {
    throw new Error(`Organization ${clerkOrgId} not found for membership`);
  }

  const role = mapClerkRole(clerkRole);

  await withMembershipsRepo(orgId, (repo) => repo.upsert(userId, role));
};

const handleMembershipUpserted = async (data: any) => {
  await saveMembership({
    clerkUserId: data.public_user_data.user_id,
    clerkOrg: data.organization,
    clerkRole: data.role,
  });
};

const handleMembershipDeleted = async (data: any) => {
  const userId = await getUserIdByClerkUserId(data.public_user_data.user_id);
  const orgId = await getOrgIdByClerkOrgId(data.organization.id);

  if (!userId || !orgId) return;

  await withMembershipsRepo(orgId, (repo) => repo.remove(userId));
};

export const handleClerkWebhook = async (event: any) => {
  const { data, type } = event;

  switch (type) {
    case 'user.created':
      await handleUserCreated(data);
      break;

    case 'user.deleted':
      await handleUserDeleted(data);
      break;

    case 'organization.created':
    case 'organization.updated':
      await handleOrganizationUpserted(data);
      break;

    case 'organization.deleted':
      await handleOrganizationDeleted(data);
      break;

    case 'organizationMembership.created':
    case 'organizationMembership.updated':
      await retryPromise(() => handleMembershipUpserted(data));
      break;

    case 'organizationMembership.deleted':
      await handleMembershipDeleted(data);
      break;

    default:
      console.log('Unhandled event:', event.type);
  }
};
