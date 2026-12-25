'use client';

import { useReview } from '@/app/s/[tenant]/_components/review/reviewContext';

export const ReviewProgress = () => {
  const review = useReview();

  if (!review?.profileCount) return null;

  return (
    <span className='text-sm whitespace-nowrap text-gray-500'>
      {review.reviewedCount} of {review.profileCount} reviewed
    </span>
  );
};
