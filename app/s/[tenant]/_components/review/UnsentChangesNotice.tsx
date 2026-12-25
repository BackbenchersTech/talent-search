'use client';

import { useReview } from '@/app/s/[tenant]/_components/review/reviewContext';
import { WarningNotice } from '@/app/s/[tenant]/_components/WarningNotice';

export const UnsentChangesNotice = () => {
  const review = useReview();

  if (!review?.hasUnsentChanges) return null;

  return (
    <WarningNotice className='shrink-0 rounded-none border-x-0 border-t-0 px-6 py-2'>
      You have changes you haven&apos;t sent.
    </WarningNotice>
  );
};
