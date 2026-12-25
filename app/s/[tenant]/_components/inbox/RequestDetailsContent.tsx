'use client';

import { MarkUnreadButton } from '@/app/s/[tenant]/_components/inbox/MarkUnreadButton';
import { PreviousReviewList } from '@/app/s/[tenant]/_components/inbox/PreviousReviewList';
import { RequestProfileList } from '@/app/s/[tenant]/_components/inbox/RequestProfileList';
import { useUnreadCount } from '@/app/s/[tenant]/_components/navigation/UnreadCountProvider';
import { formatDateTime } from '@/app/s/[tenant]/_utils/dateTime';
import {
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { loadRequestDetails, markRequestRead } from '@/lib/data/requests/actions';
import {
  REQUEST_KIND_LABELS,
  RequestDetails,
  RequestKind,
  ReviewOutcome,
} from '@/lib/data/requests/requestTypes';
import { useEffect, useState } from 'react';

const REVIEW_KINDS: RequestKind[] = Object.values(ReviewOutcome);

const getDialogTitle = (kind: RequestKind) => {
  const label = REQUEST_KIND_LABELS[kind];

  return REVIEW_KINDS.includes(kind) ? `Review completed - ${label}` : label;
};

const RequestMessage = ({ title, message }: { title: string; message: string }) => (
  <DialogHeader>
    <DialogTitle>{title}</DialogTitle>
    <DialogDescription>{message}</DialogDescription>
  </DialogHeader>
);

interface RequestDetailsContentProps {
  requestId: string;
  onClose: () => void;
}

export const RequestDetailsContent = ({
  requestId,
  onClose,
}: RequestDetailsContentProps) => {
  // undefined while loading, null when there is no such request
  const [request, setRequest] = useState<RequestDetails | null>();
  const [failed, setFailed] = useState(false);
  const { refreshUnreadCount } = useUnreadCount();

  useEffect(() => {
    let cancelled = false;

    loadRequestDetails(requestId)
      .then((details) => {
        if (cancelled) return;

        setRequest(details);
        // the id shown, which for an older review's link is the latest one's
        if (details) {
          markRequestRead(details.id)
            .then(refreshUnreadCount)
            .catch((error) => console.error(error));
        }
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });

    return () => {
      cancelled = true;
    };
  }, [requestId, refreshUnreadCount]);

  if (failed) {
    return (
      <RequestMessage
        title='Couldn&rsquo;t load this request'
        message='Close this and try again.'
      />
    );
  }

  if (request === undefined) {
    return <RequestMessage title='Request' message='Loading…' />;
  }

  if (request === null) {
    return (
      <RequestMessage
        title='Request not found'
        message='It doesn&rsquo;t exist or may have been deleted.'
      />
    );
  }

  const {
    name,
    email,
    company,
    kind,
    sharePageTitle,
    receivedAt,
    note,
    profiles,
    previousReviews,
  } = request;

  return (
    <>
      <DialogHeader>
        <DialogTitle className='pr-6'>{getDialogTitle(kind)}</DialogTitle>
        <DialogDescription>{formatDateTime(receivedAt)}</DialogDescription>
      </DialogHeader>

      <dl className='grid gap-4 text-sm break-words'>
        <div>
          <dt className='text-gray-500'>From</dt>
          <dd>{name}</dd>
          <dd>
            <a href={`mailto:${email}`} className='underline underline-offset-2'>
              {email}
            </a>
          </dd>
        </div>

        {company && (
          <div>
            <dt className='text-gray-500'>Company</dt>
            <dd>{company}</dd>
          </div>
        )}

        {sharePageTitle && (
          <div>
            <dt className='text-gray-500'>Share page</dt>
            <dd>{sharePageTitle}</dd>
          </div>
        )}

        <div>
          <dt className='text-gray-500'>Message</dt>
          <dd className='whitespace-pre-wrap'>{note || 'No message'}</dd>
        </div>

        {profiles.length > 0 && (
          <div>
            <dt className='mb-1 text-gray-500'>Profiles</dt>
            <dd>
              <RequestProfileList profiles={profiles} />
            </dd>
          </div>
        )}

        {previousReviews.length > 0 && (
          <div>
            <dt className='mb-1 text-gray-500'>Previous reviews</dt>
            <dd>
              <PreviousReviewList reviews={previousReviews} />
            </dd>
          </div>
        )}
      </dl>

      <DialogFooter>
        <MarkUnreadButton requestId={request.id} onMarked={onClose} />
      </DialogFooter>
    </>
  );
};
