'use client';

import { RequestForm } from '@/app/s/[tenant]/_components/requests/RequestForm';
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
  className,
}: {
  profileId: string;
  title: string;
  refCode: string;
  className?: string;
}) => {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className={className}>
          <EnvelopeIcon className='size-4' />
          {TITLE}
        </Button>
      </DialogTrigger>

      <DialogContent className='sm:max-w-[425px]'>
        <DialogHeader>
          <DialogTitle>{TITLE}</DialogTitle>
          <DialogDescription>
            {title} · Ref: {refCode}
          </DialogDescription>
        </DialogHeader>

        <RequestForm
          profileId={profileId}
          notePlaceholder='Share any details about the role and hiring timeline'
          onSuccess={() => setOpen(false)}
        />
      </DialogContent>
    </Dialog>
  );
};
