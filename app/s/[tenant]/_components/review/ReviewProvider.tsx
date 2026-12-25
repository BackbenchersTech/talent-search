'use client';

import { ReviewContext } from '@/app/s/[tenant]/_components/review/reviewContext';
import { saveRecipientDecision } from '@/lib/data/sharePages/actions';
import {
  RecipientDecision,
  RecipientDecisions,
} from '@/lib/data/sharePages/sharePageTypes';
import { usePathname, useRouter } from 'next/navigation';
import { ReactNode, useState } from 'react';
import { toast } from 'sonner';

interface ReviewProviderProps {
  sharePageSlug: string;
  // in page order
  profiles: { id: string; title: string }[];
  // only set for a recipient
  initialDecisions?: RecipientDecisions;
  children: ReactNode;
}

export const ReviewProvider = ({
  sharePageSlug,
  profiles,
  initialDecisions,
  children,
}: ReviewProviderProps) => {
  const isRecipient = initialDecisions !== undefined;
  const [decisions, setDecisions] = useState(initialDecisions ?? {});

  const router = useRouter();
  const pathname = usePathname();

  const getNextUndecided = (profileId: string) => {
    const index = profiles.findIndex(({ id }) => id === profileId);
    const others = [...profiles.slice(index + 1), ...profiles.slice(0, index)];

    return others.find(({ id }) => !decisions[id])?.id;
  };

  const reviewedCount = profiles.filter(({ id }) => decisions[id]).length;

  const show = (profileId: string) => {
    router.replace(`${pathname}?profileId=${profileId}`, { scroll: false });
  };

  const save = async (
    profileId: string,
    previous: RecipientDecision | undefined,
    next: RecipientDecision | undefined,
  ) => {
    setDecisions((current) => ({ ...current, [profileId]: next }));

    const revert = (message: string) => {
      setDecisions((current) =>
        current[profileId] === next ? { ...current, [profileId]: previous } : current,
      );
      toast.error(message);
      return false;
    };

    try {
      const result = await saveRecipientDecision({
        sharePageSlug,
        profileId,
        decision: next ?? null,
      });

      return result.error ? revert(result.error) : true;
    } catch {
      return revert('We couldn’t save that. Check your connection and try again.');
    }
  };

  const undo = async (
    profileId: string,
    previous: RecipientDecision | undefined,
    next: RecipientDecision,
  ) => {
    if (await save(profileId, next, previous)) show(profileId);
  };

  // Save before moving on: Next never settles a server action that a navigation
  // overtakes, so a failed save would go unreported.
  const decide = async (profileId: string, decision: RecipientDecision) => {
    const previous = decisions[profileId];
    const next = previous === decision ? undefined : decision;
    const nextProfileId = next && getNextUndecided(profileId);
    const isSaved = await save(profileId, previous, next);
    const isStillOpen =
      new URLSearchParams(window.location.search).get('profileId') === profileId;

    if (!isSaved || !next || !nextProfileId || !isStillOpen) return false;

    const title = profiles.find(({ id }) => id === profileId)?.title;
    const verb = next === RecipientDecision.PASS ? 'Passed' : 'Shortlisted';

    toast(`${verb} ${title}`, {
      id: 'decision-undo',
      action: { label: 'Undo', onClick: () => undo(profileId, previous, next) },
    });
    show(nextProfileId);

    return true;
  };

  return (
    <ReviewContext.Provider
      value={
        isRecipient
          ? {
              getDecision: (profileId) => decisions[profileId],
              decide,
              getNextUndecided,
              skipTo: show,
              reviewedCount,
              profileCount: profiles.length,
            }
          : null
      }
    >
      {children}
    </ReviewContext.Provider>
  );
};
