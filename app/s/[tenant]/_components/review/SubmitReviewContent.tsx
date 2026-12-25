'use client';

import { RequestSent } from '@/app/s/[tenant]/_components/requests/RequestSent';
import { SubmitReviewForm } from '@/app/s/[tenant]/_components/review/SubmitReviewForm';
import { useState } from 'react';

// Holds the sent state inside the dialog content, so closing the dialog discards it.
export const SubmitReviewContent = () => {
  const [isSent, setIsSent] = useState(false);

  if (isSent) {
    return (
      <RequestSent unavailableCount={0}>
        <p className='text-sm text-gray-500'>
          You can change your choices and send it again.
        </p>
      </RequestSent>
    );
  }

  return <SubmitReviewForm onSent={() => setIsSent(true)} />;
};
