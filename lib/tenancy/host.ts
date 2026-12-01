import {
  ALIAS_DOMAINS,
  CANONICAL_DOMAIN,
  DEV_DOMAIN,
  RESERVED_SUBDOMAINS,
} from './config';
import { getSlugError } from './slug';

export type HostContext =
  /** The canonical domain itself (or `localhost`): marketing site and auth pages. */
  | { kind: 'root' }
  /** An alias domain (or a subdomain of one). Redirect to the canonical domain. */
  | { kind: 'alias'; subdomain: string | null }
  /** A subdomain we keep for ourselves (`www`, `blog`, ...). */
  | { kind: 'reserved'; subdomain: string }
  /** `<slug>.<canonical domain>`. The slug may still not exist in the database. */
  | { kind: 'tenant'; slug: string }
  /** Under our domain but can't be a tenant (`a--b`, `a.b`, ...). Answer with a 404. */
  | { kind: 'invalid'; subdomain: string }
  /** Not one of our domains (e.g. a `*.vercel.app` deployment). */
  | { kind: 'foreign' };

type TenancyDomains = {
  canonicalDomain: string;
  aliasDomains: readonly string[];
  devDomain: string;
};

const DEFAULT_DOMAINS: TenancyDomains = {
  canonicalDomain: CANONICAL_DOMAIN,
  aliasDomains: ALIAS_DOMAINS,
  devDomain: DEV_DOMAIN,
};

/** Lowercases and strips the port and any trailing dot from a `Host` header. */
export const normalizeHost = (host: string) =>
  host.trim().toLowerCase().replace(/:\d+$/, '').replace(/\.$/, '');

/** The part of `hostname` in front of `.domain`: `''` for the domain itself, `null` when unrelated. */
const getSubdomain = (hostname: string, domain: string) => {
  if (hostname === domain) return '';

  return hostname.endsWith(`.${domain}`) ? hostname.slice(0, -(domain.length + 1)) : null;
};

export const parseHost = (
  hostHeader: string | null | undefined,
  domains: TenancyDomains = DEFAULT_DOMAINS,
): HostContext => {
  if (!hostHeader) return { kind: 'foreign' };

  const hostname = normalizeHost(hostHeader);

  for (const aliasDomain of domains.aliasDomains) {
    const subdomain = getSubdomain(hostname, aliasDomain);

    if (subdomain !== null) {
      return { kind: 'alias', subdomain: subdomain || null };
    }
  }

  // locally there are no tenant hosts: tenants are served at `localhost/s/<tenant>`
  if (hostname === domains.devDomain) return { kind: 'root' };

  const subdomain = getSubdomain(hostname, domains.canonicalDomain);

  if (subdomain === null) return { kind: 'foreign' };
  if (subdomain === '') return { kind: 'root' };

  if (RESERVED_SUBDOMAINS.has(subdomain)) {
    return { kind: 'reserved', subdomain };
  }

  // the wildcard certificate and DNS only cover one level (`a.b.cruflo.com` is not served)
  if (subdomain.includes('.') || getSlugError(subdomain) !== null) {
    return { kind: 'invalid', subdomain };
  }

  return { kind: 'tenant', slug: subdomain };
};
