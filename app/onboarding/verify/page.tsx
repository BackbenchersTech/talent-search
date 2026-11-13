'use client';

import { CANONICAL_DOMAIN } from '@/lib/tenancy/config';
import { tenantOrigin } from '@/lib/tenancy/origin';
import { tenantRoute } from '@/lib/tenancy/paths';
import { useOrganization } from '@clerk/nextjs';
import { useEffect } from 'react';

export default function OnboardingVerifyPage() {
  const { organization, isLoaded } = useOrganization();

  useEffect(() => {
    if (isLoaded && organization?.slug) {
      const { host, origin } = window.location;

      // only the real domain serves tenant subdomains (not localhost or a `*.vercel.app` preview)
      window.location.href =
        host === CANONICAL_DOMAIN || host.endsWith(`.${CANONICAL_DOMAIN}`)
          ? `${tenantOrigin(organization.slug)}/home`
          : `${origin}${tenantRoute(organization.slug, '/home')}`;
    }
  }, [isLoaded, organization]);

  return <>Setting up your workspace...</>;
}
