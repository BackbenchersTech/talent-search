import { auth } from '@clerk/nextjs/server';

export async function getClerkAuthContext() {
  const { userId: clerkUserId, orgId: clerkOrgId } = await auth();

  if (!clerkUserId) {
    throw new Error('Unauthorized');
  }

  return { clerkUserId, clerkOrgId };
}
