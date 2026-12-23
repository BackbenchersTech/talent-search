'use client';

import { SharePageDialog } from '@/app/s/[tenant]/_components/sharePages/SharePageDialog';
import { Button } from '@/components/ui/button';
import { SharePageSettings } from '@/lib/data/sharePages/sharePageTypes';
import { PencilIcon } from '@heroicons/react/24/outline';

const EDIT_LABEL = 'Edit share page';

interface EditSharePageButtonProps {
  sharePage: SharePageSettings;
  hasRecipients: boolean;
}

export const EditSharePageButton = ({
  sharePage,
  hasRecipients,
}: EditSharePageButtonProps) => (
  <SharePageDialog sharePage={sharePage} hasRecipients={hasRecipients}>
    <Button
      variant='ghost'
      size='icon-sm'
      className='text-gray-500 hover:bg-gray-200 hover:text-gray-700'
      aria-label={EDIT_LABEL}
      title={EDIT_LABEL}
    >
      <PencilIcon className='size-4' />
    </Button>
  </SharePageDialog>
);
