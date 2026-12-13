'use client';

import { ManageSharePageProfilesPicker } from '@/app/s/[tenant]/_components/sharePages/ManageSharePageProfilesPicker';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { ReactNode } from 'react';

interface ManageSharePageProfilesDialogProps {
  sharePageId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** A `DialogTrigger`, when the dialog has its own button */
  children?: ReactNode;
}

export const ManageSharePageProfilesDialog = ({
  sharePageId,
  open,
  onOpenChange,
  children,
}: ManageSharePageProfilesDialogProps) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    {children}

    <DialogContent className='sm:max-w-[560px]'>
      <DialogHeader>
        <DialogTitle>Manage profiles</DialogTitle>
        <DialogDescription>Select the profiles to show on this page.</DialogDescription>
      </DialogHeader>

      <ManageSharePageProfilesPicker
        sharePageId={sharePageId}
        onClose={() => onOpenChange(false)}
      />
    </DialogContent>
  </Dialog>
);
