import { getSafeReturnUrl, tenantHomeUrl } from '@/lib/tenancy/redirects';
import { auth, clerkClient } from '@clerk/nextjs/server';
import { NextRequest, NextResponse } from 'next/server';

export const GET = async (request: NextRequest) => {
  const { origin, searchParams } = request.nextUrl;
  const redirectTo = (path: string) => NextResponse.redirect(new URL(path, origin));

  const { userId: clerkUserId } = await auth.protect();

  const returnUrl = getSafeReturnUrl(searchParams.get('redirect_url'), origin);

  if (returnUrl) {
    return NextResponse.redirect(returnUrl);
  }

  const client = await clerkClient();
  const { data } = await client.users.getOrganizationMembershipList({
    userId: clerkUserId,
    limit: 100,
  });

  if (data.length === 0) {
    return redirectTo('/onboarding');
  }

  const slug = data[0].organization.slug;

  if (data.length === 1 && slug) {
    const host = request.headers.get('host') ?? '';

    return redirectTo(tenantHomeUrl(slug, { host }));
  }

  return redirectTo('/organizations');
};
