/**
 * Internal route prefix for tenant pages: `app/s/[tenant]/...`.
 */
export const TENANT_ROUTE_PREFIX = '/s';

/** The internal route of one tenant's page: `tenantRoute('acme', '/home')` -> `/s/acme/home`. */
export const tenantRoute = (tenant: string, path = '') =>
  `${TENANT_ROUTE_PREFIX}/${tenant}${path}`;

/**
 * The URL to link to for a tenant page. Build every tenant link with this so there is
 * a single place to change once `customer1.<domain>/candidates` is served by rewriting
 * tenant hosts to the internal route. Until then it is the internal route.
 */
export const tenantPath = (tenant: string, path = '') => tenantRoute(tenant, path);

/** The internal route pattern shared by all tenants, for `revalidatePath(pattern, 'page')`. */
export const tenantRoutePattern = (path = '') => tenantRoute('[tenant]', path);
