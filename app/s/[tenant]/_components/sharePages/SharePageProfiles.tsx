'use client';

import { ConfirmDialog } from '@/app/s/[tenant]/_components/ConfirmDialog';
import { RecipientDecisionList } from '@/app/s/[tenant]/_components/review/RecipientDecisionList';
import { ManageSharePageProfilesButton } from '@/app/s/[tenant]/_components/sharePages/ManageSharePageProfilesButton';
import { Button } from '@/components/ui/button';
import { removeSharePageProfile } from '@/lib/data/sharePages/actions';
import {
  SharePageDecisionsByProfile,
  SharePageDraft,
  SharePageProfile,
  SharePageProfileDecision,
} from '@/lib/data/sharePages/sharePageTypes';
import { tenantPath } from '@/lib/tenancy/paths';
import { TrashIcon } from '@heroicons/react/24/outline';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState, useTransition } from 'react';
import { toast } from 'sonner';

const getRemovalWarning = (decisions: SharePageProfileDecision[]) => {
  const who =
    decisions.length === 1
      ? `${decisions[0].recipientName} has`
      : `${decisions.length} recipients have`;
  const whose = decisions.length === 1 ? 'that choice' : 'their choices';

  return `${who} sent you a choice on this profile. Removing it hides ${whose} from this page until you add the profile again. Anything not yet sent is permanently deleted.`;
};

const UNSENT_REMOVAL_WARNING =
  'A client has a choice on this profile that they haven’t sent yet. Removing it permanently deletes that choice. This action cannot be undone.';

interface SharePageProfileRowProps {
  sharePageId: string;
  profile: SharePageProfile;
  decisions?: SharePageProfileDecision[];
  hasDraft: boolean;
}

const SharePageProfileRow = ({
  sharePageId,
  profile,
  decisions,
  hasDraft,
}: SharePageProfileRowProps) => {
  const { tenant } = useParams<{ tenant: string }>();
  const [isPending, startTransition] = useTransition();
  const [isConfirming, setIsConfirming] = useState(false);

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

  const requestRemove = () => {
    if (decisions || hasDraft) {
      setIsConfirming(true);
    } else {
      handleRemove();
    }
  };

  return (
    <li className='flex items-center justify-between gap-4 px-4 py-3'>
      <div className='flex min-w-0 flex-col items-start gap-1.5'>
        <Link
          href={tenantPath(
            tenant,
            `/candidates/${profile.candidateId}/profiles/${profile.id}`,
          )}
          className='group flex min-w-0 flex-col'
        >
          <span className='truncate font-medium underline-offset-2 group-hover:underline'>
            {profile.title}
          </span>
          <span className='truncate text-sm text-gray-600'>{profile.candidateName}</span>
        </Link>

        {decisions && <RecipientDecisionList decisions={decisions} />}
      </div>

      <div className='flex shrink-0 items-center gap-4'>
        <span className='text-sm text-gray-500'>Ref: {profile.refCode}</span>

        <Button variant='outline' size='sm' onClick={requestRemove} disabled={isPending}>
          <TrashIcon className='size-4' />
          <span>{isPending ? 'Removing…' : 'Remove'}</span>
        </Button>
      </div>

      <ConfirmDialog
        open={isConfirming}
        onOpenChange={setIsConfirming}
        title='Remove profile'
        description={decisions ? getRemovalWarning(decisions) : UNSENT_REMOVAL_WARNING}
        confirmLabel='Remove'
        pendingLabel='Removing…'
        confirmVariant='destructive'
        isPending={isPending}
        onConfirm={handleRemove}
      />
    </li>
  );
};

interface SharePageProfilesProps {
  sharePageId: string;
  profiles: SharePageProfile[];
  decisions: SharePageDecisionsByProfile;
  drafts: SharePageDraft[];
}

export const SharePageProfiles = ({
  sharePageId,
  profiles,
  decisions,
  drafts,
}: SharePageProfilesProps) =>
  profiles.length ? (
    <ul className='divide-y rounded-md border'>
      {profiles.map((profile) => (
        <SharePageProfileRow
          key={profile.id}
          sharePageId={sharePageId}
          profile={profile}
          decisions={decisions[profile.id]}
          hasDraft={drafts.some(({ profileId }) => profileId === profile.id)}
        />
      ))}
    </ul>
  ) : (
    <div className='flex flex-col items-center gap-4 rounded-md border border-dashed p-6 text-center text-sm text-gray-600'>
      <p>No profiles on this page yet.</p>

      <ManageSharePageProfilesButton sharePageId={sharePageId} hasProfiles={false} />
    </div>
  );
