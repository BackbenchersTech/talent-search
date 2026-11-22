import { db } from '@/lib/db/client';
import { Organizations } from '@/lib/db/schema';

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
