'use client';

import { RequestDetailsContent } from '@/app/s/[tenant]/_components/inbox/RequestDetailsContent';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { useState } from 'react';

interface RequestDialogProps {
  requestId: string | null;
  onClose: () => void;
}

export const RequestDialog = ({ requestId, onClose }: RequestDialogProps) => {
  // The URL drops the id as soon as the dialog closes, so keep the last one to
  // show while it fades out.
  const [shownId, setShownId] = useState(requestId);

  if (requestId && requestId !== shownId) setShownId(requestId);

  return (
    <Dialog
      open={Boolean(requestId)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className='max-h-[calc(100dvh-2rem)] overflow-y-auto'>
        {shownId && (
          <RequestDetailsContent key={shownId} requestId={shownId} onClose={onClose} />
        )}
      </DialogContent>
    </Dialog>
  );
};
