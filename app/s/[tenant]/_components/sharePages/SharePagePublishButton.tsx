'use client';

import { ManageSharePageProfilesDialog } from '@/app/s/[tenant]/_components/sharePages/ManageSharePageProfilesDialog';
import { Button } from '@/components/ui/button';
import {
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from '@/components/ui/popover';
import { publishSharePage } from '@/lib/data/sharePages/actions';
import { useState, useTransition } from 'react';
import { toast } from 'sonner';

interface SharePagePublishButtonProps {
  sharePageId: string;
  profileCount: number;
}

export const SharePagePublishButton = ({
  sharePageId,
  profileCount,
}: SharePagePublishButtonProps) => {
  const [isPending, startTransition] = useTransition();
  const [isAddingProfiles, setIsAddingProfiles] = useState(false);

  const handlePublish = () => {
    startTransition(async () => {
      const result = await publishSharePage(sharePageId);

      if (result.error) {
        toast.error(result.error);
        return;
      }

      toast.success('Share page published');
    });
  };

  return (
    <>
      {profileCount ? (
        <Button size='sm' onClick={handlePublish} disabled={isPending}>
          Publish
        </Button>
      ) : (
        // reads as disabled, but `disabled` would stop the checklist from opening, so a
        // click does nothing and only the button's background fades, not the badge
        <Popover
          onOpenChange={(open, details) => {
            if (!open && details.reason === 'trigger-press') details.cancel();
          }}
        >
          <PopoverTrigger
            openOnHover
            delay={100}
            closeDelay={200}
            render={
              <Button
                size='sm'
                className='bg-primary/50 hover:bg-primary/50 cursor-default'
                aria-disabled
                disabled={isPending}
                aria-label='Publish, 1 thing to fix'
              />
            }
          >
            Publish
            <span className='flex size-4.5 items-center justify-center rounded-full bg-red-600 text-[11px] font-semibold text-white'>
              1
            </span>
          </PopoverTrigger>

          <PopoverContent align='end'>
            <PopoverTitle className='border-b'>Needed before publishing</PopoverTitle>

            <ul className='pt-1'>
              <li>
                <PopoverClose
                  className='hover:bg-accent focus-visible:bg-accent w-full cursor-pointer rounded-sm px-2 py-1.5 text-left text-sm outline-hidden'
                  onClick={() => setIsAddingProfiles(true)}
                >
                  Add a profile
                </PopoverClose>
              </li>
            </ul>
          </PopoverContent>
        </Popover>
      )}

      <ManageSharePageProfilesDialog
        sharePageId={sharePageId}
        open={isAddingProfiles}
        onOpenChange={setIsAddingProfiles}
      />
    </>
  );
};
