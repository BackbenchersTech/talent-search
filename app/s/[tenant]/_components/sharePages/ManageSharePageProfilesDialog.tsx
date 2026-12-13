'use client';

import { ManageSharePageProfilesPicker } from '@/app/s/[tenant]/_components/sharePages/ManageSharePageProfilesPicker';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { ReactNode, useState } from 'react';

interface ManageSharePageProfilesDialogProps {
  sharePageId: string;
  /** Element that opens the dialog (button, link, etc.). */
  children: ReactNode;
}

export const ManageSharePageProfilesDialog = ({
  sharePageId,
  children,
}: ManageSharePageProfilesDialogProps) => {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>

      <DialogContent className='sm:max-w-[560px]'>
        <DialogHeader>
          <DialogTitle>Manage profiles</DialogTitle>
          <DialogDescription>Select the profiles to show on this page.</DialogDescription>
        </DialogHeader>

        <ManageSharePageProfilesPicker
          sharePageId={sharePageId}
          onClose={() => setOpen(false)}
        />
      </DialogContent>
    </Dialog>
  );
};
