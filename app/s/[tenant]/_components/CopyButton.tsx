'use client';

import { copyToClipboard } from '@/app/s/[tenant]/_utils/copyToClipboard';
import { Button } from '@/components/ui/button';
import { CheckIcon, ClipboardIcon } from '@heroicons/react/24/outline';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

const COPIED_DURATION_MS = 2000;

interface CopyButtonProps {
  value: string;
  /** What is being copied, as in "Copy link". */
  noun: string;
}

export const CopyButton = ({ value, noun }: CopyButtonProps) => {
  const [hasCopied, setHasCopied] = useState(false);

  useEffect(() => {
    if (!hasCopied) return;

    const timeout = setTimeout(() => setHasCopied(false), COPIED_DURATION_MS);

    return () => clearTimeout(timeout);
  }, [hasCopied]);

  const handleCopy = async () => {
    if (await copyToClipboard(value)) {
      setHasCopied(true);
    } else {
      toast.error(`Could not copy the ${noun}.`);
    }
  };

  const label = hasCopied ? 'Copied' : `Copy ${noun}`;

  return (
    <Button
      type='button'
      variant='outline'
      size='icon'
      aria-label={label}
      title={label}
      onClick={handleCopy}
    >
      {hasCopied ? (
        <CheckIcon className='size-4' />
      ) : (
        <ClipboardIcon className='size-4' />
      )}
    </Button>
  );
};
