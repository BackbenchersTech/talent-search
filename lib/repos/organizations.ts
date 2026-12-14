import { db } from '@/lib/db/client';
import { Memberships, Organizations, Users } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

export const getOrgIdByClerkOrgId = async (clerkOrgId: string) => {
  const [organization] = await db
    .select({ id: Organizations.id })
    .from(Organizations)
    .where(eq(Organizations.clerkOrgId, clerkOrgId))
    .limit(1);

  return organization?.id ?? null;
};

export const getOrganizationName = async (orgId: string) => {
  const [organization] = await db
    .select({ name: Organizations.name })
    .from(Organizations)
    .where(eq(Organizations.id, orgId))
    .limit(1);

  return organization?.name ?? null;
};

export const upsertOrganization = async ({
  clerkOrgId,
  name,
  slug,
}: {
  clerkOrgId: string;
  name: string;
  slug: string;
}) => {
  const [organization] = await db
    .insert(Organizations)
    .values({ clerkOrgId, name, slug })
    .onConflictDoUpdate({ target: Organizations.clerkOrgId, set: { name, slug } })
    .returning({ id: Organizations.id });

  return organization;
};

export const deleteOrganizationByClerkOrgId = async (clerkOrgId: string) => {
  await db.delete(Organizations).where(eq(Organizations.clerkOrgId, clerkOrgId));
};

export const listOrganizationsForUser = async (clerkUserId: string) =>
  await db
    .select({ id: Organizations.id, slug: Organizations.slug })
    .from(Memberships)
    .innerJoin(Users, eq(Memberships.userId, Users.id))
    .innerJoin(Organizations, eq(Memberships.orgId, Organizations.id))
    .where(eq(Users.clerkUserId, clerkUserId));
