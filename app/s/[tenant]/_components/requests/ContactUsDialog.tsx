'use client';

import {
  RequestForm,
  SentRequest,
} from '@/app/s/[tenant]/_components/requests/RequestForm';
import { RequestSent } from '@/app/s/[tenant]/_components/requests/RequestSent';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { ReactNode, useState } from 'react';

/** The trigger is passed as children, so the header link and the end-of-list card can share this. */
export const ContactUsDialog = ({ children }: { children: ReactNode }) => {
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
      <DialogTrigger asChild>{children}</DialogTrigger>

      <DialogContent className='sm:max-w-[425px]'>
        {sent ? (
          <RequestSent {...sent} />
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>Contact us</DialogTitle>
              <DialogDescription>
                Tell us what you&rsquo;re looking for and we&rsquo;ll get back to you.
              </DialogDescription>
            </DialogHeader>

            <RequestForm
              notePlaceholder='Share any details about your hiring needs'
              onSuccess={setSent}
            />
          </>
        )}
      </DialogContent>
    </Dialog>
  );
};
