/**
 * Domain setup for the multi-tenant app.
 *
 * - The canonical domain serves the marketing site, auth pages and every tenant
 *   (`customer1.<canonical>`).
 * - Alias domains only redirect to the canonical domain (same subdomain, same path).
 *
 * `NEXT_PUBLIC_` so client components (e.g. onboarding) can build tenant URLs.
 */
export const CANONICAL_DOMAIN = (
  process.env.NEXT_PUBLIC_CANONICAL_DOMAIN ?? 'cruflo.com'
).toLowerCase();

export const ALIAS_DOMAINS = (process.env.NEXT_PUBLIC_ALIAS_DOMAINS ?? 'cruflo.ai')
  .split(',')
  .map((domain) => domain.trim().toLowerCase())
  .filter(Boolean);

/** Hostname used for local development, where tenants are served at `localhost/s/<tenant>`. */
export const DEV_DOMAIN = 'localhost';

/**
 * Subdomains that can never be a tenant. Some are real DNS records (Clerk), the
 * rest are held back for our own use.
 */
export const RESERVED_SUBDOMAINS: ReadonlySet<string> = new Set([
  // site and app
  'www',
  'app',
  'api',
  'admin',
  'dashboard',
  'login',
  'signup',
  'auth',
  'billing',
  'status',
  'staging',
  'dev',
  'local',
  'qa',
  'test',
  'demo',
  'share',
  // content
  'blog',
  'careers',
  'docs',
  'help',
  'support',
  'about',
  'press',
  // static and infra
  'cdn',
  'assets',
  'static',
  'mail',
  'email',
  'smtp',
  'ns1',
  'ns2',
  // Clerk DNS records (accounts, clerk, clkmail, clk._domainkey, clk2._domainkey)
  'accounts',
  'clerk',
  'clkmail',
  'clk',
  'clk2',
]);

/** Request header carrying the tenant slug. Set by `proxy.ts` (never trusted from the client). */
export const TENANT_HEADER = 'x-tenant-slug';
