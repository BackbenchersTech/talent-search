'use client';

import { AddSharePageRecipientForm } from '@/app/s/[tenant]/_components/sharePages/AddSharePageRecipientForm';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { RecipientSuggestion } from '@/lib/data/sharePages/sharePageTypes';
import { ReactNode } from 'react';

interface AddSharePageRecipientDialogProps {
  sharePageId: string;
  suggestions: RecipientSuggestion[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** A `DialogTrigger`, when the dialog has its own button */
  children?: ReactNode;
}

export const AddSharePageRecipientDialog = ({
  sharePageId,
  suggestions,
  open,
  onOpenChange,
  children,
}: AddSharePageRecipientDialogProps) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    {children}

    <DialogContent className='sm:max-w-[480px]'>
      <DialogHeader>
        <DialogTitle>Add recipient</DialogTitle>
        <DialogDescription>
          Add the person you&apos;re sending this page to.
        </DialogDescription>
      </DialogHeader>

      <AddSharePageRecipientForm
        sharePageId={sharePageId}
        suggestions={suggestions}
        onSuccess={() => onOpenChange(false)}
      />
    </DialogContent>
  </Dialog>
);
