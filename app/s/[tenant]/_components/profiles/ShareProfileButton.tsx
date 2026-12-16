'use client';

import { ShareProfileDialogContent } from '@/app/s/[tenant]/_components/profiles/ShareProfileDialogContent';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTrigger } from '@/components/ui/dialog';

const focusDialog = (event: Event) => {
  event.preventDefault();
  (event.target as HTMLElement).focus();
};

interface ShareProfileButtonProps {
  profileId: string;
  title: string;
}

export const ShareProfileButton = ({ profileId, title }: ShareProfileButtonProps) => (
  <Dialog>
    <DialogTrigger asChild>
      <Button size='sm'>Share</Button>
    </DialogTrigger>

    <DialogContent
      className='max-h-[calc(100dvh-2rem)] grid-cols-1 overflow-y-auto sm:max-w-[480px]'
      onOpenAutoFocus={focusDialog}
    >
      <ShareProfileDialogContent profileId={profileId} title={title} />
    </DialogContent>
  </Dialog>
);
