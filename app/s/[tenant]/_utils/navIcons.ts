import { NavKeys, type NavKey } from '@/app/s/[tenant]/_utils/navigation';
import { InboxIcon, ShareIcon, UsersIcon } from '@heroicons/react/24/outline';
import type { ComponentType } from 'react';

export const NAV_ICONS: Record<NavKey, ComponentType<{ className?: string }>> = {
  [NavKeys.INBOX]: InboxIcon,
  [NavKeys.CANDIDATES]: UsersIcon,
  [NavKeys.SHARE_PAGES]: ShareIcon,
};
