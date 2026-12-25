import { formatDateTime } from '@/app/s/[tenant]/_utils/dateTime';
import { ReviewOutcome } from '@/lib/data/requests/requestTypes';
import { RecipientReview } from '@/lib/data/sharePages/sharePageTypes';

const OUTCOME_LABELS: Record<ReviewOutcome, string> = {
  shortlist: 'Sent a shortlist',
  shortlist_and_more: 'Sent a shortlist and wants more candidates',
  more_candidates: 'Asked for more candidates',
};

export const RecipientReviewStatus = ({ review }: { review: RecipientReview }) => (
  <>
    <span className='text-sm font-medium'>{OUTCOME_LABELS[review.outcome]}</span>
    <span className='text-sm text-gray-500'>{formatDateTime(review.sentAt)}</span>

    {review.note && (
      <p className='mt-1 text-sm break-words whitespace-pre-line text-gray-600'>
        &ldquo;{review.note}&rdquo;
      </p>
    )}
  </>
);
