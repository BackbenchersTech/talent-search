'use client';

import { tenantHomeUrl } from '@/lib/tenancy/redirects';
import { OrganizationList } from '@clerk/nextjs';

export const OrganizationPicker = () => (
  <OrganizationList
    hidePersonal
    afterSelectOrganizationUrl={(organization) =>
      tenantHomeUrl(organization.slug ?? '', window.location)
    }
  />
);
