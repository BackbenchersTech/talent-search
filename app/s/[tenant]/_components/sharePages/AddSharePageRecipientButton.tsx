'use client';

import { AddSharePageRecipientDialog } from '@/app/s/[tenant]/_components/sharePages/AddSharePageRecipientDialog';
import { Button } from '@/components/ui/button';
import { DialogTrigger } from '@/components/ui/dialog';
import { RecipientSuggestion } from '@/lib/data/sharePages/sharePageTypes';
import { PlusIcon } from '@heroicons/react/24/outline';
import { useState } from 'react';

const ADD_LABEL = 'Add recipient';

interface AddSharePageRecipientButtonProps {
  sharePageId: string;
  suggestions: RecipientSuggestion[];
}

export const AddSharePageRecipientButton = ({
  sharePageId,
  suggestions,
}: AddSharePageRecipientButtonProps) => {
  const [open, setOpen] = useState(false);

  return (
    <AddSharePageRecipientDialog
      sharePageId={sharePageId}
      suggestions={suggestions}
      open={open}
      onOpenChange={setOpen}
    >
      <DialogTrigger asChild>
        <Button
          variant='ghost'
          size='icon-sm'
          className='text-gray-500 hover:bg-gray-200 hover:text-gray-700'
          aria-label={ADD_LABEL}
          title={ADD_LABEL}
        >
          <PlusIcon className='size-4' />
        </Button>
      </DialogTrigger>
    </AddSharePageRecipientDialog>
  );
};
