'use client';

import { ShortlistContext } from '@/app/s/[tenant]/_components/shortlist/shortlistContext';
import {
  LoadShortlistProfiles,
  ShortlistDialog,
} from '@/app/s/[tenant]/_components/shortlist/ShortlistDialog';
import {
  NO_PROFILES,
  getShortlist,
  setShortlist,
  subscribeToShortlist,
} from '@/app/s/[tenant]/_components/shortlist/shortlistStore';
import { MAX_REQUEST_PROFILES } from '@/lib/data/requests/requestTypes';
import { ReactNode, useCallback, useState, useSyncExternalStore } from 'react';

interface ShortlistProviderProps {
  tenant: string;
  sharePageSlug?: string;
  recipientName?: string;
  loadProfiles: LoadShortlistProfiles;
  children: ReactNode;
}

// The shortlist lives in the visitor's browser, one per agency and one per share page
// (localhost serves every agency from one origin, so the key carries the tenant).
export const ShortlistProvider = ({
  tenant,
  sharePageSlug,
  recipientName,
  loadProfiles,
  children,
}: ShortlistProviderProps) => {
  const key = sharePageSlug
    ? `shortlist:${tenant}:share:${sharePageSlug}`
    : `shortlist:${tenant}`;
  const [isOpen, setIsOpen] = useState(false);
  const profileIds = useSyncExternalStore(
    subscribeToShortlist,
    () => getShortlist(key),
    () => NO_PROFILES,
  );

  const toggle = useCallback(
    (profileId: string) => {
      const current = getShortlist(key);

      if (current.includes(profileId)) {
        setShortlist(
          key,
          current.filter((id) => id !== profileId),
        );
      } else if (current.length >= MAX_REQUEST_PROFILES) {
        setIsOpen(true);
      } else {
        setShortlist(key, [...current, profileId]);
      }
    },
    [key],
  );

  const keepOnly = useCallback(
    (keep: string[]) => {
      const current = getShortlist(key);
      const kept = current.filter((id) => keep.includes(id));

      if (kept.length !== current.length) {
        setShortlist(key, kept);
      }
    },
    [key],
  );

  const remove = useCallback(
    (profileId: string) => keepOnly(getShortlist(key).filter((id) => id !== profileId)),
    [key, keepOnly],
  );

  const clear = useCallback(() => setShortlist(key, NO_PROFILES), [key]);
  const open = useCallback(() => setIsOpen(true), []);

  return (
    <ShortlistContext.Provider
      value={{
        profileIds,
        sharePageSlug,
        recipientName,
        isShortlisted: (profileId) => profileIds.includes(profileId),
        toggle,
        remove,
        keepOnly,
        clear,
        open,
      }}
    >
      {children}

      <ShortlistDialog
        open={isOpen}
        onOpenChange={setIsOpen}
        loadProfiles={loadProfiles}
      />
    </ShortlistContext.Provider>
  );
};
