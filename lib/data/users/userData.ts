import { getUserIdByClerkUserId, upsertUser } from '@/lib/repos/users';
import { clerkClient } from '@clerk/nextjs/server';

export const getOrCreateUserId = async (clerkUserId: string) => {
  const existingUserId = await getUserIdByClerkUserId(clerkUserId);

  if (existingUserId) return existingUserId;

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
