import { rootOrigin, tenantOrigin } from './origin';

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

/**
 * The absolute URL of a tenant page, for copying and sending. Locally there is no tenant
 * host, so it takes this window's origin and can only run in the browser.
 */
export const tenantUrl = (tenant: string, path = '') =>
  `${process.env.NODE_ENV === 'production' ? tenantOrigin(tenant) : window.location.origin}${tenantPath(tenant, path)}`;

/**
 * The absolute URL of a tenant page, built on the server for an email, where there is no
 * page to be relative to. Locally there are no tenant hosts, so it is the internal route
 * on the `host` of the request being served (the dev port varies). In production `host`
 * is ignored and the origin comes from the configured domain.
 */
export const tenantUrlForHost = (slug: string, path: string, host: string) =>
  process.env.NODE_ENV === 'production'
    ? `${tenantOrigin(slug)}${path}`
    : `http://${host}${tenantRoute(slug, path)}`;

/** The internal route pattern shared by all tenants, for `revalidatePath(pattern, 'page')`. */
export const tenantRoutePattern = (path = '') => tenantRoute('[tenant]', path);

/**
 * The URL to link to a page on the marketing/auth site (`/login`, `/login-verify`) from
 * anywhere, including a tenant host where a plain path would resolve to the tenant.
 * Locally everything shares `localhost`, so it is the plain path.
 */
export const rootPath = (path = '/') =>
  process.env.NODE_ENV === 'production' ? `${rootOrigin()}${path}` : path;
