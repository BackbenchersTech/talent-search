'use client';

import { Button } from '@/components/ui/button';
import { removeSharePageProfile } from '@/lib/data/sharePages/actions';
import { SharePageProfile } from '@/lib/data/sharePages/sharePageTypes';
import { useTransition } from 'react';
import { toast } from 'sonner';

interface SharePageProfileRowProps {
  sharePageId: string;
  profile: SharePageProfile;
}

const SharePageProfileRow = ({ sharePageId, profile }: SharePageProfileRowProps) => {
  const [isPending, startTransition] = useTransition();

  const handleRemove = () => {
    startTransition(async () => {
      const result = await removeSharePageProfile(sharePageId, profile.id);

      if (result.error) {
        toast.error(result.error);
        return;
      }

      toast.success('Profile removed');
    });
  };

  return (
    <li className='flex items-center justify-between gap-4 px-4 py-3'>
      <div className='flex min-w-0 flex-col'>
        <span className='truncate font-medium'>{profile.candidateName}</span>
        <span className='truncate text-sm text-gray-600'>{profile.title}</span>
      </div>

      <div className='flex shrink-0 items-center gap-4'>
        <span className='text-sm text-gray-500'>Ref: {profile.refCode}</span>

        <Button variant='outline' size='sm' onClick={handleRemove} disabled={isPending}>
          {isPending ? 'Removing…' : 'Remove'}
        </Button>
      </div>
    </li>
  );
};

interface SharePageProfilesProps {
  sharePageId: string;
  profiles: SharePageProfile[];
}

export const SharePageProfiles = ({ sharePageId, profiles }: SharePageProfilesProps) =>
  profiles.length ? (
    <ul className='divide-y rounded-md border'>
      {profiles.map((profile) => (
        <SharePageProfileRow
          key={profile.id}
          sharePageId={sharePageId}
          profile={profile}
        />
      ))}
    </ul>
  ) : (
    <div className='rounded-md border border-dashed p-6 text-center text-sm text-gray-600'>
      No profiles on this page yet.
    </div>
  );
