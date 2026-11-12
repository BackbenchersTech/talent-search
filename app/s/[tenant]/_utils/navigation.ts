import { tenantPath } from '@/lib/tenancy/paths';
export const NavKeys = {
  EXPLORE: 'EXPLORE',
  HOME: 'HOME',
  CANDIDATES: 'CANDIDATES',
  ANALYTICS: 'ANALYTICS',
} as const;

export type NavKey = (typeof NavKeys)[keyof typeof NavKeys];

export type NavItem = {
  key: NavKey;
  label: string;
  /** Href of the nav item, built with `tenantPath`. */
  href: string;
};

export const createNavItems = (tenant: string): NavItem[] => [
  { key: NavKeys.EXPLORE, label: 'Explore', href: tenantPath(tenant, '/explore') },
  { key: NavKeys.HOME, label: 'Home', href: tenantPath(tenant, '/home') },
  {
    key: NavKeys.CANDIDATES,
    label: 'Candidates',
    href: tenantPath(tenant, '/candidates'),
  },
  { key: NavKeys.ANALYTICS, label: 'Analytics', href: tenantPath(tenant, '/analytics') },
];

export const isActive = (pathname: string, href: string): boolean =>
  pathname === href || pathname.startsWith(`${href}/`);
