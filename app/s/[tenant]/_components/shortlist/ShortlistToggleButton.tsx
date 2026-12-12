'use client';

import { useShortlist } from '@/app/s/[tenant]/_components/shortlist/shortlistContext';
import { Button } from '@/components/ui/button';
import { CheckIcon, PlusIcon } from '@heroicons/react/24/outline';

export const ShortlistToggleButton = ({ profileId }: { profileId: string }) => {
  const { isShortlisted, toggle } = useShortlist();
  const shortlisted = isShortlisted(profileId);

  return (
    <Button
      variant='outline'
      aria-pressed={shortlisted}
      onClick={() => toggle(profileId)}
    >
      {shortlisted ? <CheckIcon className='size-4' /> : <PlusIcon className='size-4' />}
      {shortlisted ? 'Shortlisted' : 'Shortlist'}
    </Button>
  );
};
