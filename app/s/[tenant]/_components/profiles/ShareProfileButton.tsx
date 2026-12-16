'use client';

import { ShareProfileLink } from '@/app/s/[tenant]/_components/profiles/ShareProfileLink';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';

interface ShareProfileButtonProps {
  profileId: string;
  title: string;
}

export const ShareProfileButton = ({ profileId, title }: ShareProfileButtonProps) => (
  <Dialog>
    <DialogTrigger asChild>
      <Button size='sm'>Share</Button>
    </DialogTrigger>

    <DialogContent className='sm:max-w-[480px]'>
      <DialogHeader>
        <DialogTitle>Share &ldquo;{title}&rdquo;</DialogTitle>
        <DialogDescription>Send this profile to a client.</DialogDescription>
      </DialogHeader>

      <ShareProfileLink profileId={profileId} />
    </DialogContent>
  </Dialog>
);
