'use client';

import { RecipientDecision } from '@/lib/data/sharePages/sharePageTypes';
import { createContext, useContext } from 'react';

interface ReviewContextValue {
  sharePageSlug: string;
  getDecision: (profileId: string) => RecipientDecision | undefined;
  // choosing the current decision again takes it back; true if the panel moved on
  decide: (profileId: string, decision: RecipientDecision) => Promise<boolean>;
  getNextUndecided: (profileId: string) => string | undefined;
  skipTo: (profileId: string) => void;
  reviewedCount: number;
  profileCount: number;
  shortlistedCount: number;
  isSubmitOpen: boolean;
  setIsSubmitOpen: (isOpen: boolean) => void;
  // false until a review has been sent
  hasUnsentChanges: boolean;
  recordSentDecisions: () => void;
}

export const ReviewContext = createContext<ReviewContextValue | null>(null);

// null unless the visitor came through their personal link
export const useReview = () => useContext(ReviewContext);
