/* eslint-disable @typescript-eslint/no-explicit-any */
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
import { clerkClient } from '@clerk/nextjs/server';
import { retryPromise } from '../utils/retryPromise';

const isUniqueViolation = (error: unknown) => {
  const e = error as { code?: string; cause?: { code?: string } };

  return e?.code === '23505' || e?.cause?.code === '23505';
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

// A reserved or taken slug can't be retried into validity, so it's logged and skipped
// instead of failing the webhook; the tenant keeps its previous slug.
const handleOrganizationUpserted = async (data: any) => {
  const slugError = getSlugError(data.slug);

  if (slugError) {
    console.error(`Skipping organization ${data.id}: slug "${data.slug}": ${slugError}`);
    return;
  }

  try {
    await upsertOrganization({ clerkOrgId: data.id, name: data.name, slug: data.slug });
  } catch (error) {
    if (!isUniqueViolation(error)) throw error;

    console.error(
      `Skipping organization ${data.id}: slug "${data.slug}" is already taken`,
    );
  }
};

const handleOrganizationDeleted = async (data: any) => {
  await deleteOrganizationByClerkOrgId(data.id);
};

const getOrCreateUserId = async (clerkUserId: string) => {
  // get internal userId
  const existingUserId = await getUserIdByClerkUserId(clerkUserId);
  if (existingUserId) return existingUserId;

  // The membership payload has no email, so a missing user is read from Clerk. If that
  // lookup fails it throws, so the webhook responds 500 and Clerk retries.
  const client = await clerkClient();
  const clerkUser = await client.users.getUser(clerkUserId);
  const email =
    clerkUser.primaryEmailAddress?.emailAddress ??
    clerkUser.emailAddresses[0]?.emailAddress;

  if (!email) {
    throw new Error(`User ${clerkUserId} has no email address`);
  }

  const name = `${clerkUser.firstName ?? ''} ${clerkUser.lastName ?? ''}`.trim();
  const user = await upsertUser({ clerkUserId, email, name });

  return user.id;
};

const handleMembershipUpserted = async (data: any) => {
  const clerkUserId = data.public_user_data.user_id;
  const clerkOrgId = data.organization.id;

  const userId = await getOrCreateUserId(clerkUserId);

  // Clerk fires this event alongside organization.created, in no guaranteed order.
  await handleOrganizationUpserted({
    id: clerkOrgId,
    name: data.organization.name,
    slug: data.organization.slug,
  });

  // get internal organizationID
  const orgId = await getOrgIdByClerkOrgId(clerkOrgId);

  if (!orgId) {
    throw new Error(`Organization ${clerkOrgId} not found for membership`);
  }

  const role = mapClerkRole(data.role);

  await withMembershipsRepo(orgId, (repo) => repo.upsert(userId, role));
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
