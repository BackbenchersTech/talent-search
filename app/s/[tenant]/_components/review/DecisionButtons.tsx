'use client';

import { useReview } from '@/app/s/[tenant]/_components/review/reviewContext';
import { Button } from '@/components/ui/button';
import { RecipientDecision } from '@/lib/data/sharePages/sharePageTypes';
import { CheckIcon, PlusIcon, XMarkIcon } from '@heroicons/react/24/outline';

export const DecisionButtons = ({ profileId }: { profileId: string }) => {
  const review = useReview();

  if (!review) return null;

  const decision = review.getDecision(profileId);
  const isShortlisted = decision === RecipientDecision.SHORTLIST;
  const isPassed = decision === RecipientDecision.PASS;

  return (
    <div className='flex items-center gap-3'>
      <Button
        className='flex-1'
        variant={isShortlisted ? 'default' : 'outline'}
        aria-pressed={isShortlisted}
        onClick={() => review.decide(profileId, RecipientDecision.SHORTLIST)}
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
        onClick={() => review.decide(profileId, RecipientDecision.PASS)}
      >
        <XMarkIcon className='size-4' />
        {isPassed ? 'Passed' : 'Pass'}
      </Button>
    </div>
  );
};
