import { TENANT_HEADER } from '@/lib/tenancy/config';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { getClerkAuthContext } from './getClerkAuthContext';
import { getOrgBySlug } from './getOrgBySlug';
import { isOrgMember } from './isOrgMember';

// The org comes from the tenant being visited (set by the proxy from the host
// or the /s/<slug> path), never from the session's active org, and the user
// must belong to it. Unknown tenants and non-members both 404 so a tenant's
// existence isn't revealed.
export async function getAppContext() {
  const tenant = (await headers()).get(TENANT_HEADER);
  if (!tenant) throw new Error('No tenant');

  const { clerkUserId, clerkOrgId: activeClerkOrgId } = await getClerkAuthContext();

  const org = await getOrgBySlug(tenant);
  if (!org || !(await isOrgMember(clerkUserId, org.clerkOrgId, activeClerkOrgId))) {
    notFound();
  }

  return { clerkUserId, orgId: org.id };
}
