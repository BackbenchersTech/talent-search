'use client';

import { loadUnreadCount } from '@/lib/data/requests/actions';
import { usePathname } from 'next/navigation';
import { createContext, useCallback, useContext, useEffect, useState } from 'react';

const UnreadCountContext = createContext({
  unreadCount: 0,
  refreshUnreadCount: () => {},
});

export const useUnreadCount = () => useContext(UnreadCountContext);

export const UnreadCountProvider = ({ children }: { children: React.ReactNode }) => {
  const [unreadCount, setUnreadCount] = useState(0);
  const pathname = usePathname();

  const refreshUnreadCount = useCallback(() => {
    loadUnreadCount()
      .then(setUnreadCount)
      .catch((error) => console.error(error));
  }, []);

  // fetched here because a layout isn't rendered again on navigation
  useEffect(() => {
    refreshUnreadCount();
  }, [pathname, refreshUnreadCount]);

  return (
    <UnreadCountContext value={{ unreadCount, refreshUnreadCount }}>
      {children}
    </UnreadCountContext>
  );
};
