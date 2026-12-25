'use client';

import { useUnreadCount } from '@/app/s/[tenant]/_components/navigation/UnreadCountProvider';
import { Button } from '@/components/ui/button';
import { markRequestUnread } from '@/lib/data/requests/actions';
import { useTransition } from 'react';
import { toast } from 'sonner';

interface MarkUnreadButtonProps {
  requestId: string;
  onMarked: () => void;
}

export const MarkUnreadButton = ({ requestId, onMarked }: MarkUnreadButtonProps) => {
  const [isPending, startTransition] = useTransition();
  const { refreshUnreadCount } = useUnreadCount();

  const handleClick = () => {
    startTransition(async () => {
      try {
        await markRequestUnread(requestId);
        refreshUnreadCount();
        onMarked();
      } catch {
        toast.error('Could not mark this as unread. Please try again.');
      }
    });
  };

  return (
    <Button variant='outline' size='sm' onClick={handleClick} disabled={isPending}>
      Mark as unread
    </Button>
  );
};
