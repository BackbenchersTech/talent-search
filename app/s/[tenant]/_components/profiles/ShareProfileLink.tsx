'use client';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { tenantUrl } from '@/lib/tenancy/paths';
import { useParams } from 'next/navigation';
import { useId } from 'react';
import { toast } from 'sonner';

interface ShareProfileLinkProps {
  profileId: string;
}

export const ShareProfileLink = ({ profileId }: ShareProfileLinkProps) => {
  const { tenant } = useParams<{ tenant: string }>();
  const inputId = useId();
  const url = `${tenantUrl(tenant)}?profileId=${profileId}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      toast.success('Link copied');
    } catch {
      toast.error('Could not copy the link.');
    }
  };

  return (
    <div className='flex flex-col gap-2'>
      <Label htmlFor={inputId}>Public link</Label>

      <div className='flex items-center gap-2'>
        <Input
          id={inputId}
          value={url}
          readOnly
          onFocus={(event) => event.target.select()}
        />

        <Button type='button' variant='outline' onClick={handleCopy}>
          Copy
        </Button>
      </div>

      <p className='text-sm text-gray-500'>Anyone can view. Candidate name hidden.</p>
    </div>
  );
};
