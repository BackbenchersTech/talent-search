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
import { SharePageSettings } from '@/lib/data/sharePages/sharePageTypes';
import { ReactNode, useState } from 'react';

const CREATE_DESCRIPTION =
  "Name the page and choose how it's shared. Add profiles once it's created.";

const EDIT_DESCRIPTION = "Change the page name, address and how it's shared.";

interface SharePageDialogProps {
  /** The page being edited; without it the dialog creates a page. */
  sharePage?: SharePageSettings;
  hasRecipients?: boolean;
  /** Element that opens the dialog (button, link, etc.). */
  children: ReactNode;
}

export const SharePageDialog = ({
  sharePage,
  hasRecipients,
  children,
}: SharePageDialogProps) => {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>

      <DialogContent className='sm:max-w-[480px]'>
        <DialogHeader>
          <DialogTitle>{sharePage ? 'Edit share page' : 'New share page'}</DialogTitle>
          <DialogDescription>
            {sharePage ? EDIT_DESCRIPTION : CREATE_DESCRIPTION}
          </DialogDescription>
        </DialogHeader>

        <SharePageForm
          sharePage={sharePage}
          hasRecipients={hasRecipients}
          onSuccess={() => setOpen(false)}
        />
      </DialogContent>
    </Dialog>
  );
};
