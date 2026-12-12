'use client';

import { createContext, useContext } from 'react';

interface ShortlistContextValue {
  profileIds: string[];
  isShortlisted: (profileId: string) => boolean;
  // adds or removes; a full shortlist opens the dialog instead of adding
  toggle: (profileId: string) => void;
  remove: (profileId: string) => void;
  // drops ids that are no longer published
  keepOnly: (profileIds: string[]) => void;
  clear: () => void;
  open: () => void;
}

export const ShortlistContext = createContext<ShortlistContextValue | null>(null);

export const useShortlist = () => {
  const value = useContext(ShortlistContext);
  if (!value) {
    throw new Error('useShortlist must be used inside ShortlistProvider');
  }

  return value;
};
