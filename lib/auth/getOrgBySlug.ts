import { db } from '@/lib/db/client';
import { Organizations } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { cache } from 'react';

export const getOrgBySlug = cache(async (slug: string) => {
  const [org] = await db
    .select({ id: Organizations.id, clerkOrgId: Organizations.clerkOrgId })
    .from(Organizations)
    .where(eq(Organizations.slug, slug))
    .limit(1);

  return org ?? null;
});
