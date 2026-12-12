'use client';

import { useShortlist } from '@/app/s/[tenant]/_components/shortlist/shortlistContext';
import { Button } from '@/components/ui/button';

export const ShortlistButton = () => {
  const { profileIds, open } = useShortlist();

  return (
    <Button variant='outline' className='shadow-none' onClick={open}>
      Shortlist ({profileIds.length})
    </Button>
  );
};
