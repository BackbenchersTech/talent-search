'use client';

import { ReviewContext } from '@/app/s/[tenant]/_components/review/reviewContext';
import { saveRecipientDecision } from '@/lib/data/sharePages/actions';
import {
  RecipientDecision,
  RecipientDecisions,
} from '@/lib/data/sharePages/sharePageTypes';
import { ReactNode, startTransition, useState } from 'react';
import { toast } from 'sonner';

interface ReviewProviderProps {
  sharePageSlug: string;
  // only set for a recipient
  initialDecisions?: RecipientDecisions;
  children: ReactNode;
}

export const ReviewProvider = ({
  sharePageSlug,
  initialDecisions,
  children,
}: ReviewProviderProps) => {
  const [decisions, setDecisions] = useState(initialDecisions ?? {});

  const decide = (profileId: string, decision: RecipientDecision) => {
    const previous = decisions[profileId];
    const next = previous === decision ? undefined : decision;

    setDecisions((current) => ({ ...current, [profileId]: next }));

    const revert = (message: string) => {
      setDecisions((current) =>
        current[profileId] === next ? { ...current, [profileId]: previous } : current,
      );
      toast.error(message);
    };

    startTransition(async () => {
      try {
        const result = await saveRecipientDecision({
          sharePageSlug,
          profileId,
          decision: next ?? null,
        });

        if (result.error) revert(result.error);
      } catch {
        revert('We couldn’t save that. Check your connection and try again.');
      }
    });
  };

  return (
    <ReviewContext.Provider
      value={
        initialDecisions
          ? { getDecision: (profileId) => decisions[profileId], decide }
          : null
      }
    >
      {children}
    </ReviewContext.Provider>
  );
};
