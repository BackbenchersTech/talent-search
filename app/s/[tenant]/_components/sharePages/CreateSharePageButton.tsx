'use client';

import { SharePageDialog } from '@/app/s/[tenant]/_components/sharePages/SharePageDialog';
import { Button } from '@/components/ui/button';
import { PlusIcon } from '@heroicons/react/24/outline';

export const CreateSharePageButton = () => (
  <SharePageDialog>
    <Button>
      <PlusIcon className='size-4' />
      <span>New share page</span>
    </Button>
  </SharePageDialog>
);
