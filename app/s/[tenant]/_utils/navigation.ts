import { tenantPath } from '@/lib/tenancy/paths';

export const NavKeys = {
  INBOX: 'INBOX',
  CANDIDATES: 'CANDIDATES',
  SHARE_PAGES: 'SHARE_PAGES',
} as const;

export type NavKey = (typeof NavKeys)[keyof typeof NavKeys];

export type NavItem = {
  key: NavKey;
  label: string;
  /** Href of the nav item, built with `tenantPath`. */
  href: string;
};

export const createNavItems = (tenant: string): NavItem[] => [
  {
    key: NavKeys.INBOX,
    label: 'Inbox',
    href: tenantPath(tenant, '/inbox'),
  },
  {
    key: NavKeys.CANDIDATES,
    label: 'Candidates',
    href: tenantPath(tenant, '/candidates'),
  },
  {
    key: NavKeys.SHARE_PAGES,
    label: 'Share Pages',
    href: tenantPath(tenant, '/share-pages'),
  },
];

export const isActive = (pathname: string, href: string): boolean =>
  pathname === href || pathname.startsWith(`${href}/`);
