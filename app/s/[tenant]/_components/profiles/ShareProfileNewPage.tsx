'use client';

import { SharePageForm } from '@/app/s/[tenant]/_components/sharePages/SharePageForm';
import { Button } from '@/components/ui/button';
import { DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { CreatedSharePage } from '@/lib/data/sharePages/sharePageTypes';
import { ArrowLeftIcon } from '@heroicons/react/24/outline';

interface ShareProfileNewPageProps {
  profileId: string;
  onBack: () => void;
  onCreated: (page?: CreatedSharePage) => void;
}

export const ShareProfileNewPage = ({
  profileId,
  onBack,
  onCreated,
}: ShareProfileNewPageProps) => (
  <>
    <DialogHeader>
      <Button
        type='button'
        variant='ghost'
        size='sm'
        className='-ml-2 self-start text-gray-600'
        onClick={onBack}
      >
        <ArrowLeftIcon className='size-4' />
        Back
      </Button>

      <DialogTitle>New share page</DialogTitle>
      <DialogDescription>
        This profile is added, and the page goes live as soon as it&apos;s created.
      </DialogDescription>
    </DialogHeader>

    <SharePageForm profileId={profileId} onSuccess={onCreated} />
  </>
);
