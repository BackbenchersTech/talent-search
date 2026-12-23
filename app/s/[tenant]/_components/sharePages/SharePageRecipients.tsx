'use client';

import { Button } from '@/components/ui/button';
import { removeSharePageRecipient } from '@/lib/data/sharePages/actions';
import { SharePageRecipient } from '@/lib/data/sharePages/sharePageTypes';
import { TrashIcon } from '@heroicons/react/24/outline';
import { useTransition } from 'react';
import { toast } from 'sonner';

const REMOVE_LABEL = 'Remove recipient';

interface SharePageRecipientRowProps {
  sharePageId: string;
  recipient: SharePageRecipient;
}

const SharePageRecipientRow = ({
  sharePageId,
  recipient,
}: SharePageRecipientRowProps) => {
  const [isPending, startTransition] = useTransition();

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

  return (
    <li className='flex items-center justify-between gap-4 py-2 first:pt-0 last:pb-0'>
      <div className='flex min-w-0 flex-col'>
        <span className='truncate font-medium'>{recipient.name}</span>
        <span className='truncate text-sm text-gray-600'>{recipient.email}</span>
      </div>

      <Button
        variant='ghost'
        size='icon-sm'
        className='shrink-0 text-gray-400 hover:text-gray-600'
        onClick={handleRemove}
        disabled={isPending}
        aria-label={REMOVE_LABEL}
        title={REMOVE_LABEL}
      >
        <TrashIcon className='size-4' />
      </Button>
    </li>
  );
};

interface SharePageRecipientsProps {
  sharePageId: string;
  recipients: SharePageRecipient[];
}

export const SharePageRecipients = ({
  sharePageId,
  recipients,
}: SharePageRecipientsProps) =>
  recipients.length ? (
    <ul className='divide-y'>
      {recipients.map((recipient) => (
        <SharePageRecipientRow
          key={recipient.id}
          sharePageId={sharePageId}
          recipient={recipient}
        />
      ))}
    </ul>
  ) : (
    <p className='text-center text-sm text-gray-600'>
      No recipients yet. Add the people you&apos;re sending this page to.
    </p>
  );
