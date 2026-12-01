import { withMembershipsRepo } from '@/lib/repos/memberships';
import { cache } from 'react';

export const isOrgMember = cache(
  async (clerkUserId: string, orgId: string) =>
    await withMembershipsRepo(orgId, (repo) => repo.isMember(clerkUserId)),
);
