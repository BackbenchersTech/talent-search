'use client';

import { RecipientDecision } from '@/lib/data/sharePages/sharePageTypes';
import { createContext, useContext } from 'react';

interface ReviewContextValue {
  getDecision: (profileId: string) => RecipientDecision | undefined;
  // choosing the current decision again takes it back
  decide: (profileId: string, decision: RecipientDecision) => void;
}

export const ReviewContext = createContext<ReviewContextValue | null>(null);

// null unless the visitor came through their personal link
export const useReview = () => useContext(ReviewContext);
