'use client';

import { useReview } from '@/app/s/[tenant]/_components/review/reviewContext';
import { Button } from '@/components/ui/button';
import { RecipientDecision } from '@/lib/data/sharePages/sharePageTypes';
import { CheckIcon, PlusIcon, XMarkIcon } from '@heroicons/react/24/outline';
import { useState } from 'react';

export const DecisionButtons = ({ profileId }: { profileId: string }) => {
  const review = useReview();
  const [isSaving, setIsSaving] = useState(false);

  if (!review) return null;

  const decision = review.getDecision(profileId);
  const isShortlisted = decision === RecipientDecision.SHORTLIST;
  const isPassed = decision === RecipientDecision.PASS;
  const nextProfileId = review.getNextUndecided(profileId);

  // A second tap would take the decision back. Moving on remounts the panel, which
  // clears this.
  const decide = async (choice: RecipientDecision) => {
    if (isSaving) return;

    setIsSaving(true);
    if (!(await review.decide(profileId, choice))) setIsSaving(false);
  };

  return (
    <div className='flex flex-col gap-3'>
      {review.reviewedCount === review.profileCount && (
        <p className='text-center text-sm text-gray-500'>
          You&apos;ve reviewed every profile.
        </p>
      )}

      <div className='flex items-center gap-3'>
        <Button
          className='flex-1'
          variant={isShortlisted ? 'default' : 'outline'}
          aria-pressed={isShortlisted}
          onClick={() => decide(RecipientDecision.SHORTLIST)}
        >
          {isShortlisted ? (
            <CheckIcon className='size-4' />
          ) : (
            <PlusIcon className='size-4' />
          )}
          {isShortlisted ? 'Shortlisted' : 'Shortlist'}
        </Button>

        <Button
          className='flex-1'
          variant={isPassed ? 'default' : 'outline'}
          aria-pressed={isPassed}
          onClick={() => decide(RecipientDecision.PASS)}
        >
          <XMarkIcon className='size-4' />
          {isPassed ? 'Passed' : 'Pass'}
        </Button>

        {nextProfileId && (
          <Button variant='ghost' onClick={() => review.skipTo(nextProfileId)}>
            Skip
          </Button>
        )}
      </div>
    </div>
  );
};
