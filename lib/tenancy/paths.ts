/**
 * Internal route prefix for tenant pages: `app/s/[tenant]/...`.
 */
export const TENANT_ROUTE_PREFIX = '/s';

/** The internal route of one tenant's page: `tenantRoute('acme', '/home')` -> `/s/acme/home`. */
export const tenantRoute = (tenant: string, path = '') =>
  `${TENANT_ROUTE_PREFIX}/${tenant}${path}`;

/**
 * The URL to link to for a tenant page. Build every tenant link with this. On the real
 * domain tenants have their own host (`customer1.<domain>/candidates`, the proxy rewrites
 * it to the internal route), so the link is the plain path. Locally there are no tenant
 * hosts, so it is the internal route (`localhost/s/customer1/candidates`).
 */
export const tenantPath = (tenant: string, path = '') =>
  process.env.NODE_ENV === 'production' ? path || '/' : tenantRoute(tenant, path);

/** The internal route pattern shared by all tenants, for `revalidatePath(pattern, 'page')`. */
export const tenantRoutePattern = (path = '') => tenantRoute('[tenant]', path);
