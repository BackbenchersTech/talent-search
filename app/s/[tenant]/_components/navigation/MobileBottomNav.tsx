'use client';

import { NavUnreadBadge } from '@/app/s/[tenant]/_components/navigation/NavUnreadBadge';
import { useUnreadCount } from '@/app/s/[tenant]/_components/navigation/UnreadCountProvider';
import { createNavItems, isActive, NavKeys } from '@/app/s/[tenant]/_utils/navigation';
import { NAV_ICONS } from '@/app/s/[tenant]/_utils/navIcons';
import { cn } from '@/lib/utils/cn';
import Link from 'next/link';
import { useParams, usePathname } from 'next/navigation';

export const MobileBottomNav = () => {
  const { unreadCount } = useUnreadCount();
  const params = useParams<{ tenant: string }>();
  const pathName = usePathname();
  const items = createNavItems(params.tenant);

  return (
    <footer className='fixed bottom-0 left-0 z-50 w-screen border-t bg-white py-3 sm:hidden'>
      <ul role='list' className='flex items-center justify-around'>
        {items.map((item) => {
          const Icon = NAV_ICONS[item.key];
          const badgeCount = item.key === NavKeys.INBOX ? unreadCount : 0;

          return (
            <li key={item.key} className='relative'>
              <Link
                href={item.href}
                className={cn(
                  'group flex aspect-square w-[40px] flex-col items-center justify-center gap-1 text-black',
                  { 'text-brand': isActive(pathName, item.href) },
                )}
              >
                <div className='relative transition-all duration-300'>
                  <Icon className='size-5 stroke-2' />
                  {badgeCount > 0 && <NavUnreadBadge count={badgeCount} />}
                </div>

                <span className='text-center text-[10px] whitespace-nowrap'>
                  {item.label}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </footer>
  );
};
