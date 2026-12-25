import { syncMemberships } from '@/lib/data/organizations/syncMemberships';
import { listOrganizationsForUser } from '@/lib/repos/organizations';
import { getSafeReturnUrl, tenantHomeUrl } from '@/lib/tenancy/redirects';
import { auth } from '@clerk/nextjs/server';
import { NextRequest, NextResponse } from 'next/server';

export const GET = async (request: NextRequest) => {
  const { origin, searchParams } = request.nextUrl;
  const redirectTo = (path: string) => NextResponse.redirect(new URL(path, origin));

  const { userId: clerkUserId } = await auth.protect();

  let organizations = await listOrganizationsForUser(clerkUserId);

  // Someone who just accepted an invite can get here before the membership webhook.
  if (organizations.length === 0) {
    await syncMemberships(clerkUserId);
    organizations = await listOrganizationsForUser(clerkUserId);
  }

  const returnUrl = getSafeReturnUrl(searchParams.get('redirect_url'), origin);

  if (returnUrl) {
    return NextResponse.redirect(returnUrl);
  }

  if (organizations.length === 0) {
    return redirectTo('/onboarding');
  }

  if (organizations.length === 1) {
    const host = request.headers.get('host') ?? '';

    return redirectTo(tenantHomeUrl(organizations[0].slug, { host }));
  }

  return redirectTo('/organizations');
};
