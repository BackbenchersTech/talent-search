import { db } from '@/lib/db/client';
import { Users } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

export const upsertUser = async ({
  clerkUserId,
  email,
  name,
}: {
  clerkUserId: string;
  email: string;
  name: string;
}) => {
  const [user] = await db
    .insert(Users)
    .values({ clerkUserId, email, name })
    .onConflictDoUpdate({ target: Users.clerkUserId, set: { email, name } })
    .returning({ id: Users.id });

  return user;
};

export const getUserIdByClerkUserId = async (clerkUserId: string) => {
  const [user] = await db
    .select({ id: Users.id })
    .from(Users)
    .where(eq(Users.clerkUserId, clerkUserId))
    .limit(1);

  return user?.id ?? null;
};

export const deleteUserByClerkUserId = async (clerkUserId: string) => {
  await db.delete(Users).where(eq(Users.clerkUserId, clerkUserId));
};
