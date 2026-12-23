import { getOrgIdBySlug } from '@/lib/auth/getOrgIdBySlug';
import { openSharePageAsRecipient } from '@/lib/data/sharePages/sharePageData';
import { tenantPath } from '@/lib/tenancy/paths';
import { NextRequest, NextResponse } from 'next/server';

export const GET = async (
  request: NextRequest,
  { params }: { params: Promise<{ tenant: string; slug: string; token?: string[] }> },
) => {
  const { tenant, slug, token } = await params;
  const [recipientToken] = token ?? [];
  const orgId = recipientToken ? await getOrgIdBySlug(tenant) : null;

  if (orgId) {
    await openSharePageAsRecipient(orgId, slug, recipientToken);
  }

  return NextResponse.redirect(
    new URL(
      tenantPath(tenant, `/share/${encodeURIComponent(slug)}`),
      request.nextUrl.origin,
    ),
  );
};
