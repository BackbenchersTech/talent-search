'use client';

import { ManageSharePageProfilesDialog } from '@/app/s/[tenant]/_components/sharePages/ManageSharePageProfilesDialog';
import { Button } from '@/components/ui/button';
import { PencilIcon, PlusIcon } from '@heroicons/react/24/outline';

interface ManageSharePageProfilesButtonProps {
  sharePageId: string;
  /** A page with no profiles has nothing to manage yet, so the button says Add. */
  hasProfiles: boolean;
}

export const ManageSharePageProfilesButton = ({
  sharePageId,
  hasProfiles,
}: ManageSharePageProfilesButtonProps) => {
  const Icon = hasProfiles ? PencilIcon : PlusIcon;

  return (
    <ManageSharePageProfilesDialog sharePageId={sharePageId}>
      <Button>
        <Icon className='size-4' />
        <span>{hasProfiles ? 'Manage profiles' : 'Add profiles'}</span>
      </Button>
    </ManageSharePageProfilesDialog>
  );
};
