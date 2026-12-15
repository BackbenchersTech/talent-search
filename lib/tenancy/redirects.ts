import { CANONICAL_DOMAIN } from './config';
import { normalizeHost, parseHost } from './host';
import { tenantOrigin } from './origin';
import { tenantRoute } from './paths';

type Location = { host: string };

/**
 * The URL of a tenant's `/home` from a page on the root site. Only the real domain
 * serves tenant hosts (not localhost or a `*.vercel.app` preview), so anywhere else
 * it is the internal route as a relative path.
 */
export const tenantHomeUrl = (slug: string, { host }: Location) => {
  const hostname = normalizeHost(host);

  return hostname === CANONICAL_DOMAIN || hostname.endsWith(`.${CANONICAL_DOMAIN}`)
    ? `${tenantOrigin(slug)}/candidates`
    : tenantRoute(slug, '/candidates');
};

/**
 * A `redirect_url` query value that is safe to redirect to, or `null`. Only our own
 * hosts qualify (the root site or a tenant), so a crafted link can't send users elsewhere.
 */
export const getSafeReturnUrl = (value: string | null, origin: string) => {
  if (!value) return null;

  try {
    const url = new URL(value, origin);

    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;

    const { kind } = parseHost(url.host);

    return url.origin === origin || kind === 'root' || kind === 'tenant'
      ? url.toString()
      : null;
  } catch {
    return null;
  }
};
