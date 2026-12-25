'use client';

import { RequestProfileList } from '@/app/s/[tenant]/_components/inbox/RequestProfileList';
import { formatDateTime } from '@/app/s/[tenant]/_utils/dateTime';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { PreviousReview, REQUEST_KIND_LABELS } from '@/lib/data/requests/requestTypes';

export const PreviousReviewList = ({ reviews }: { reviews: PreviousReview[] }) => (
  <Accordion>
    {reviews.map(({ id, kind, receivedAt, note, profiles }) => (
      <AccordionItem key={id} value={id}>
        <AccordionTrigger>
          <span className='flex-1'>{REQUEST_KIND_LABELS[kind]}</span>
          <span className='text-gray-500'>{formatDateTime(receivedAt)}</span>
        </AccordionTrigger>

        <AccordionContent className='flex flex-col gap-3'>
          <p className='whitespace-pre-wrap'>{note || 'No message'}</p>
          {profiles.length > 0 && <RequestProfileList profiles={profiles} />}
        </AccordionContent>
      </AccordionItem>
    ))}
  </Accordion>
);
