'use client';

import { useReview } from '@/app/s/[tenant]/_components/review/reviewContext';
import { SubmitReviewContent } from '@/app/s/[tenant]/_components/review/SubmitReviewContent';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTrigger } from '@/components/ui/dialog';

export const SubmitReviewButton = () => {
  const review = useReview();

  if (!review?.profileCount) return null;

  return (
    <Dialog open={review.isSubmitOpen} onOpenChange={review.setIsSubmitOpen}>
      <DialogTrigger asChild>
        <Button>Complete review</Button>
      </DialogTrigger>

      <DialogContent className='sm:max-w-[425px]'>
        <SubmitReviewContent />
      </DialogContent>
    </Dialog>
  );
};
