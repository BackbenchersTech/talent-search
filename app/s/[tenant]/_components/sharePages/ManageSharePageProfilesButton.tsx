'use client';

import { ManageSharePageProfilesDialog } from '@/app/s/[tenant]/_components/sharePages/ManageSharePageProfilesDialog';
import { Button } from '@/components/ui/button';
import { DialogTrigger } from '@/components/ui/dialog';
import {
  SharePageDecisionsByProfile,
  SharePageDraft,
} from '@/lib/data/sharePages/sharePageTypes';
import { PencilIcon, PlusIcon } from '@heroicons/react/24/outline';
import { useState } from 'react';

interface ManageSharePageProfilesButtonProps {
  sharePageId: string;
  /** A page with no profiles has nothing to manage yet, so the button says Add. */
  hasProfiles: boolean;
  decisions?: SharePageDecisionsByProfile;
  drafts?: SharePageDraft[];
}

export const ManageSharePageProfilesButton = ({
  sharePageId,
  hasProfiles,
  decisions,
  drafts,
}: ManageSharePageProfilesButtonProps) => {
  const [open, setOpen] = useState(false);
  const Icon = hasProfiles ? PencilIcon : PlusIcon;

  return (
    <ManageSharePageProfilesDialog
      sharePageId={sharePageId}
      decisions={decisions}
      drafts={drafts}
      open={open}
      onOpenChange={setOpen}
    >
      <DialogTrigger asChild>
        <Button>
          <Icon className='size-4' />
          <span>{hasProfiles ? 'Manage profiles' : 'Add profiles'}</span>
        </Button>
      </DialogTrigger>
    </ManageSharePageProfilesDialog>
  );
};
