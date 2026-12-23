'use client';

import { copyToClipboard } from '@/app/s/[tenant]/_utils/copyToClipboard';
import { Button } from '@/components/ui/button';
import { CheckIcon, ClipboardIcon } from '@heroicons/react/24/outline';
import { ComponentProps, useEffect, useState } from 'react';
import { toast } from 'sonner';

const COPIED_DURATION_MS = 2000;

interface CopyButtonProps extends Pick<
  ComponentProps<typeof Button>,
  'variant' | 'size' | 'className'
> {
  /** A function builds the text when it is copied, for text that needs the browser. */
  value: string | (() => string);
  /** What is being copied, as in "Copy link". */
  noun: string;
}

export const CopyButton = ({
  value,
  noun,
  variant = 'outline',
  size = 'icon',
  className,
}: CopyButtonProps) => {
  const [hasCopied, setHasCopied] = useState(false);

  useEffect(() => {
    if (!hasCopied) return;

    const timeout = setTimeout(() => setHasCopied(false), COPIED_DURATION_MS);

    return () => clearTimeout(timeout);
  }, [hasCopied]);

  const handleCopy = async () => {
    if (await copyToClipboard(typeof value === 'function' ? value() : value)) {
      setHasCopied(true);
    } else {
      toast.error(`Could not copy the ${noun}.`);
    }
  };

  const label = hasCopied ? 'Copied' : `Copy ${noun}`;

  return (
    <Button
      type='button'
      variant={variant}
      size={size}
      className={className}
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
