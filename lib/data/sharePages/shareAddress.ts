import { CANONICAL_DOMAIN, DEV_DOMAIN } from '@/lib/tenancy/config';
import { tenantPath } from '@/lib/tenancy/paths';

/**
 * A share page's address up to the slug, as shown to members while they pick it:
 * `acme.cruflo.com/share/`, or `localhost/s/acme/share/` in development.
 */
export const sharePageAddressPrefix = (tenant: string) =>
  `${process.env.NODE_ENV === 'production' ? `${tenant}.${CANONICAL_DOMAIN}` : DEV_DOMAIN}${tenantPath(tenant, '/share/')}`;
