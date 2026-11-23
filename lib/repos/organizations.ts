import { db } from '@/lib/db/client';
import { Organizations } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

export const getOrgIdByClerkOrgId = async (clerkOrgId: string) => {
  const [organization] = await db
    .select({ id: Organizations.id })
    .from(Organizations)
    .where(eq(Organizations.clerkOrgId, clerkOrgId))
    .limit(1);

  return organization?.id ?? null;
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
