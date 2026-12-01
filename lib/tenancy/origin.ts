import { CANONICAL_DOMAIN } from './config';

/** Origin of the marketing and auth site, e.g. `https://cruflo.com`. */
export const rootOrigin = () => `https://${CANONICAL_DOMAIN}`;

/** Origin of one tenant, e.g. `https://customer1.cruflo.com`. */
export const tenantOrigin = (slug: string) => `https://${slug}.${CANONICAL_DOMAIN}`;
