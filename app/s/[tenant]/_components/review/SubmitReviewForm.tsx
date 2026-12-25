'use client';

import { useReview } from '@/app/s/[tenant]/_components/review/reviewContext';
import { ReviewSummary } from '@/app/s/[tenant]/_components/review/ReviewSummary';
import { Button } from '@/components/ui/button';
import { DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { REQUEST_MAX_LENGTHS, ReviewOutcome } from '@/lib/data/requests/requestTypes';
import { submitReview } from '@/lib/data/sharePages/actions';
import { useId, useState, useTransition } from 'react';

interface SubmitReviewFormProps {
  onSent: () => void;
}

/**
 * Separate from the button so that closing the dialog discards the message (Radix
 * unmounts the content).
 */
export const SubmitReviewForm = ({ onSent }: SubmitReviewFormProps) => {
  const review = useReview();
  const noteId = useId();
  const [note, setNote] = useState('');
  const [error, setError] = useState<string>();
  const [isPending, startTransition] = useTransition();

  if (!review) return null;

  const {
    sharePageSlug,
    shortlistedCount,
    reviewedCount,
    profileCount,
    recordSentDecisions,
  } = review;

  const submit = (outcome: ReviewOutcome) => {
    startTransition(async () => {
      try {
        const result = await submitReview({ sharePageSlug, outcome, note });

        if (result.error) {
          setError(result.error);
          return;
        }

        recordSentDecisions();
        onSent();
      } catch {
        setError('We couldn’t send that. Check your connection and try again.');
      }
    });
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>Complete your review</DialogTitle>
        <DialogDescription>
          {shortlistedCount
            ? 'Send us your shortlist.'
            : 'You haven’t shortlisted anyone. We can look for more candidates.'}
        </DialogDescription>
      </DialogHeader>

      <ReviewSummary
        shortlisted={shortlistedCount}
        passed={reviewedCount - shortlistedCount}
        notReviewed={profileCount - reviewedCount}
      />

      <div className='flex flex-col gap-2'>
        <Label htmlFor={noteId}>
          {shortlistedCount ? 'Anything we should know?' : 'What was missing?'} (optional)
        </Label>
        <Textarea
          id={noteId}
          maxLength={REQUEST_MAX_LENGTHS.note}
          value={note}
          onChange={(event) => setNote(event.target.value)}
        />
      </div>

      {error && <p className='text-destructive text-sm'>{error}</p>}

      <div className='flex flex-col gap-2'>
        {shortlistedCount ? (
          <>
            <Button onClick={() => submit(ReviewOutcome.SHORTLIST)} disabled={isPending}>
              Submit shortlist
            </Button>
            <Button
              variant='outline'
              onClick={() => submit(ReviewOutcome.SHORTLIST_AND_MORE)}
              disabled={isPending}
            >
              Submit shortlist and request more candidates
            </Button>
          </>
        ) : (
          <Button
            onClick={() => submit(ReviewOutcome.MORE_CANDIDATES)}
            disabled={isPending}
          >
            Request more candidates
          </Button>
        )}
      </div>
    </>
  );
};
