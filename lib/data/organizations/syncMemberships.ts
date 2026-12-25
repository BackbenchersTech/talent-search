import { retryPromise } from '@/lib/utils/retryPromise';
import { saveMembership } from '@/lib/webhooks/clerk';
import { clerkClient } from '@clerk/nextjs/server';

export const syncMemberships = async (clerkUserId: string) => {
  const client = await clerkClient();
  const { data: memberships } = await client.users.getOrganizationMembershipList({
    userId: clerkUserId,
  });

  for (const { organization, role } of memberships) {
    try {
      await retryPromise(() =>
        saveMembership({ clerkUserId, clerkOrg: organization, clerkRole: role }),
      );
    } catch (error) {
      console.error(
        `Failed to sync membership of organization ${organization.id}`,
        error,
      );
    }
  }
};
