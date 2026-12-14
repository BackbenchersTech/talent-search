'use client';

import {
  RequestForm,
  SentRequest,
} from '@/app/s/[tenant]/_components/requests/RequestForm';
import { RequestSent } from '@/app/s/[tenant]/_components/requests/RequestSent';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { EnvelopeIcon } from '@heroicons/react/24/outline';
import { useState } from 'react';

const TITLE = 'Request interview';

export const RequestInterviewDialog = ({
  profileId,
  title,
  refCode,
  candidateName,
  className,
}: {
  profileId: string;
  title: string;
  refCode: string;
  // Only passed on a share page that shows names, which show no reference code
  candidateName?: string;
  className?: string;
}) => {
  const [open, setOpen] = useState(false);
  const [sent, setSent] = useState<SentRequest | null>(null);

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) setSent(null);
      }}
    >
      <DialogTrigger asChild>
        <Button className={className}>
          <EnvelopeIcon className='size-4' />
          {TITLE}
        </Button>
      </DialogTrigger>

      <DialogContent className='sm:max-w-[425px]'>
        {sent ? (
          <RequestSent {...sent} />
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>{TITLE}</DialogTitle>
              <DialogDescription>
                {candidateName
                  ? `${candidateName} · ${title}`
                  : `${title} · Ref: ${refCode}`}
              </DialogDescription>
            </DialogHeader>

            <RequestForm
              profileIds={[profileId]}
              notePlaceholder='Share any details about the role and hiring timeline'
              onSuccess={setSent}
            />
          </>
        )}
      </DialogContent>
    </Dialog>
  );
};
