'use client';

import { RequestForm } from '@/app/s/[tenant]/_components/requests/RequestForm';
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

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>

      <DialogContent className='sm:max-w-[425px]'>
        <DialogHeader>
          <DialogTitle>Contact us</DialogTitle>
          <DialogDescription>
            Tell us what you&rsquo;re looking for and we&rsquo;ll get back to you.
          </DialogDescription>
        </DialogHeader>

        <RequestForm
          notePlaceholder='Share any details about your hiring needs'
          onSuccess={() => setOpen(false)}
        />
      </DialogContent>
    </Dialog>
  );
};
