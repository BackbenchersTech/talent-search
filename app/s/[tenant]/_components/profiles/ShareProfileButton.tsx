'use client';

import { ShareProfileLink } from '@/app/s/[tenant]/_components/profiles/ShareProfileLink';
import { ShareProfilePages } from '@/app/s/[tenant]/_components/profiles/ShareProfilePages';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';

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
      <DialogHeader>
        <DialogTitle>Share &ldquo;{title}&rdquo;</DialogTitle>
        <DialogDescription>Send this profile to a client.</DialogDescription>
      </DialogHeader>

      <ShareProfileLink profileId={profileId} />

      <ShareProfilePages profileId={profileId} />
    </DialogContent>
  </Dialog>
);
