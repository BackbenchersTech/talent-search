import { clerkClient } from '@clerk/nextjs/server';
import { cache } from 'react';

// The session only carries the *active* org, so a user in several orgs can be
// a member of the tenant without it being active; fall back to Clerk then.
export const isOrgMember = cache(
  async (clerkUserId: string, clerkOrgId: string, activeClerkOrgId?: string) => {
    if (activeClerkOrgId === clerkOrgId) return true;

    const client = await clerkClient();
    const { data } = await client.users.getOrganizationMembershipList({
      userId: clerkUserId,
      limit: 100,
    });

    return data.some((membership) => membership.organization.id === clerkOrgId);
  },
);
