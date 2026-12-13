'use client';

import { SharePageForm } from '@/app/s/[tenant]/_components/sharePages/SharePageForm';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { ReactNode, useState } from 'react';

interface SharePageDialogProps {
  /** Element that opens the dialog (button, link, etc.). */
  children: ReactNode;
}

export const SharePageDialog = ({ children }: SharePageDialogProps) => {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>

      <DialogContent className='sm:max-w-[480px]'>
        <DialogHeader>
          <DialogTitle>New share page</DialogTitle>
          <DialogDescription>
            Name the page and choose how it&apos;s shared. Add profiles once it&apos;s
            created.
          </DialogDescription>
        </DialogHeader>

        <SharePageForm onSuccess={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
};
