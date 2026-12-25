'use client';

import { ConfirmDialog } from '@/app/s/[tenant]/_components/ConfirmDialog';
import { CopyButton } from '@/app/s/[tenant]/_components/CopyButton';
import { RecipientReviewStatus } from '@/app/s/[tenant]/_components/sharePages/RecipientReviewStatus';
import { formatDateTime } from '@/app/s/[tenant]/_utils/dateTime';
import { Button } from '@/components/ui/button';
import { removeSharePageRecipient } from '@/lib/data/sharePages/actions';
import {
  SharePageDecisionsByProfile,
  SharePageDraft,
  SharePageRecipient,
} from '@/lib/data/sharePages/sharePageTypes';
import { tenantUrl } from '@/lib/tenancy/paths';
import { TrashIcon } from '@heroicons/react/24/outline';
import { useParams } from 'next/navigation';
import { useState, useTransition } from 'react';
import { toast } from 'sonner';

const REMOVE_LABEL = 'Remove recipient';

const getOpenedLabel = (lastOpenedAt?: Date) =>
  lastOpenedAt ? `Opened ${formatDateTime(lastOpenedAt)}` : 'Not opened yet';

const getRemovalWarning = (name: string, count: number) => {
  const decided = count === 1 ? '1 profile' : `${count} profiles`;
  const choices = count === 1 ? 'that choice' : 'those choices';

  return `${name} has sent you choices on ${decided}. Removing them stops their link and takes ${choices} off this page. This action cannot be undone.`;
};

const getUnsentRemovalWarning = (name: string) =>
  `${name} has choices they haven’t sent yet. Removing them stops their link and permanently deletes those choices. This action cannot be undone.`;

interface SharePageRecipientRowProps {
  sharePageId: string;
  slug: string;
  recipient: SharePageRecipient;
  decisionCount: number;
  reviewedCount: number;
  profileCount: number;
}

const SharePageRecipientRow = ({
  sharePageId,
  slug,
  recipient,
  decisionCount,
  reviewedCount,
  profileCount,
}: SharePageRecipientRowProps) => {
  const { tenant } = useParams<{ tenant: string }>();
  const [isPending, startTransition] = useTransition();
  const [isConfirming, setIsConfirming] = useState(false);

  const handleRemove = () => {
    startTransition(async () => {
      const result = await removeSharePageRecipient(sharePageId, recipient.id);

      if (result.error) {
        toast.error(result.error);
        return;
      }

      toast.success('Recipient removed');
    });
  };

  const requestRemove = () => {
    if (decisionCount || reviewedCount) {
      setIsConfirming(true);
    } else {
      handleRemove();
    }
  };

  return (
    <li className='flex items-center justify-between gap-4 py-2 first:pt-0 last:pb-0'>
      <div className='flex min-w-0 flex-col'>
        <span className='truncate font-medium'>{recipient.name}</span>
        <span className='truncate text-sm text-gray-600'>{recipient.email}</span>
        {recipient.review ? (
          <RecipientReviewStatus review={recipient.review} />
        ) : (
          <>
            {reviewedCount > 0 && (
              <span className='text-sm font-medium'>
                Reviewed {reviewedCount} of {profileCount}, not sent
              </span>
            )}
            <span className='truncate text-sm text-gray-500'>
              {getOpenedLabel(recipient.lastOpenedAt)}
            </span>
          </>
        )}
      </div>

      <div className='flex shrink-0 items-center gap-1'>
        <CopyButton
          value={() => tenantUrl(tenant, `/share/${slug}/r/${recipient.token}`)}
          noun='link'
          variant='ghost'
          size='icon-sm'
          className='text-gray-400 hover:text-gray-600'
        />

        <Button
          variant='ghost'
          size='icon-sm'
          className='text-gray-400 hover:text-gray-600'
          onClick={requestRemove}
          disabled={isPending}
          aria-label={REMOVE_LABEL}
          title={REMOVE_LABEL}
        >
          <TrashIcon className='size-4' />
        </Button>
      </div>

      <ConfirmDialog
        open={isConfirming}
        onOpenChange={setIsConfirming}
        title='Remove recipient'
        description={
          decisionCount
            ? getRemovalWarning(recipient.name, decisionCount)
            : getUnsentRemovalWarning(recipient.name)
        }
        confirmLabel='Remove'
        pendingLabel='Removing…'
        confirmVariant='destructive'
        isPending={isPending}
        onConfirm={handleRemove}
      />
    </li>
  );
};

interface SharePageRecipientsProps {
  sharePageId: string;
  slug: string;
  recipients: SharePageRecipient[];
  decisions: SharePageDecisionsByProfile;
  drafts: SharePageDraft[];
  profileCount: number;
}

export const SharePageRecipients = ({
  sharePageId,
  slug,
  recipients,
  decisions,
  drafts,
  profileCount,
}: SharePageRecipientsProps) => {
  const allDecisions = Object.values(decisions).flatMap((list) => list ?? []);

  return recipients.length ? (
    <ul className='divide-y'>
      {recipients.map((recipient) => (
        <SharePageRecipientRow
          key={recipient.id}
          sharePageId={sharePageId}
          slug={slug}
          recipient={recipient}
          decisionCount={
            allDecisions.filter(({ recipientId }) => recipientId === recipient.id).length
          }
          reviewedCount={
            drafts.filter(({ recipientId }) => recipientId === recipient.id).length
          }
          profileCount={profileCount}
        />
      ))}
    </ul>
  ) : (
    <p className='text-center text-sm text-gray-600'>
      No recipients yet. Add the people you&apos;re sending this page to.
    </p>
  );
};
