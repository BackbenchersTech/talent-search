'use client';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { regenerateSharePagePasscode } from '@/lib/data/sharePages/actions';
import { formatPasscode } from '@/lib/data/sharePages/sharePageTransforms';
import { ArrowPathIcon, ClipboardIcon } from '@heroicons/react/24/outline';
import { useState, useTransition } from 'react';
import { toast } from 'sonner';

const ICON_BUTTON_CLASS = 'text-gray-500 hover:bg-gray-200 hover:text-gray-700';

interface SharePagePasscodeProps {
  sharePageId: string;
  passcode: string;
}

export const SharePagePasscode = ({ sharePageId, passcode }: SharePagePasscodeProps) => {
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const formatted = formatPasscode(passcode);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(formatted);
      toast.success('Passcode copied');
    } catch {
      toast.error('Could not copy the passcode.');
    }
  };

  const handleRegenerate = () => {
    startTransition(async () => {
      const result = await regenerateSharePagePasscode(sharePageId);

      if (result.error) {
        toast.error(result.error);
        return;
      }

      toast.success('Passcode regenerated');
      setIsConfirmOpen(false);
    });
  };

  return (
    <>
      <div className='flex h-5 items-center gap-1'>
        <span className='font-mono tracking-wide'>{formatted}</span>

        <Button
          type='button'
          variant='ghost'
          size='icon-sm'
          className={ICON_BUTTON_CLASS}
          aria-label='Copy passcode'
          title='Copy passcode'
          onClick={handleCopy}
        >
          <ClipboardIcon className='size-4' />
        </Button>

        <Button
          type='button'
          variant='ghost'
          size='icon-sm'
          className={ICON_BUTTON_CLASS}
          aria-label='Regenerate passcode'
          title='Regenerate passcode'
          onClick={() => setIsConfirmOpen(true)}
        >
          <ArrowPathIcon className='size-4' />
        </Button>
      </div>

      <Dialog open={isConfirmOpen} onOpenChange={setIsConfirmOpen}>
        <DialogContent className='sm:max-w-[425px]' showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>Regenerate passcode</DialogTitle>
            <DialogDescription>
              The current passcode stops working, and everyone viewing this page will be
              asked for the new one.
            </DialogDescription>
          </DialogHeader>

          <DialogFooter>
            <DialogClose asChild>
              <Button variant='outline' disabled={isPending}>
                Cancel
              </Button>
            </DialogClose>

            <Button onClick={handleRegenerate} disabled={isPending}>
              {isPending ? 'Regenerating…' : 'Regenerate'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};
