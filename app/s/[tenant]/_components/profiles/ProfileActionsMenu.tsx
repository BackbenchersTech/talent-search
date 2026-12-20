'use client';

import { ConfirmDialog } from '@/app/s/[tenant]/_components/ConfirmDialog';
import {
  sharePageDeleteNotice,
  sharePageRemovalNotice,
  sharePageRemovedMessage,
} from '@/app/s/[tenant]/_utils/sharePageCounts';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  deleteProfile,
  duplicateProfile,
  ProfileStatusResult,
  setProfileStatus,
} from '@/lib/data/profiles/actions';
import { Profile, ProfileStatus } from '@/lib/data/profiles/profileTypes';
import { ChevronDownIcon } from '@heroicons/react/24/outline';
import { useParams, useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { toast } from 'sonner';
import { tenantPath } from '@/lib/tenancy/paths';

type Confirmation = 'unpublish' | 'archive' | 'delete';

interface ProfileActionsMenuProps {
  profile: Profile;
  sharePageCount: number;
  canDuplicate: boolean;
}

export const ProfileActionsMenu = ({
  profile,
  sharePageCount,
  canDuplicate,
}: ProfileActionsMenuProps) => {
  const router = useRouter();
  const { tenant } = useParams<{ tenant: string }>();
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const [isPending, startTransition] = useTransition();

  const run = (fn: () => Promise<ProfileStatusResult>, successToast: string) => {
    startTransition(async () => {
      const result = await fn();

      if (result.error) {
        toast.error(result.error);
        return;
      }

      toast.success(
        result.removedFromSharePages
          ? `${successToast}. ${sharePageRemovedMessage(result.removedFromSharePages)}`
          : successToast,
      );
      setConfirmation(null);
    });
  };

  const handleDuplicate = () =>
    run(async () => {
      const result = await duplicateProfile(profile.id);

      if (result.profileId) {
        router.push(
          tenantPath(
            tenant,
            `/candidates/${profile.candidateId}/profiles/${result.profileId}`,
          ),
        );
      }

      return result;
    }, 'Profile duplicated');

  const handleUnpublish = () =>
    run(
      () => setProfileStatus(profile.id, ProfileStatus.DRAFT),
      'Profile moved to draft',
    );

  const handleArchive = () =>
    run(() => setProfileStatus(profile.id, ProfileStatus.ARCHIVED), 'Profile archived');

  const handleDelete = () =>
    run(async () => {
      const result = await deleteProfile(profile.id);

      if (!result.error) {
        router.replace(tenantPath(tenant, `/candidates/${profile.candidateId}`));
      }

      return result;
    }, 'Profile deleted');

  const requestUnpublish = () => {
    if (sharePageCount) {
      setConfirmation('unpublish');
    } else {
      handleUnpublish();
    }
  };

  const requestArchive = () => {
    if (sharePageCount) {
      setConfirmation('archive');
    } else {
      handleArchive();
    }
  };

  const handleConfirmationOpenChange = (open: boolean) => {
    if (!open) {
      setConfirmation(null);
    }
  };

  const hasItemsAboveDelete = canDuplicate || profile.status !== ProfileStatus.ARCHIVED;

  const deleteDescription = [
    `This permanently deletes ‘${profile.title}’ and its experiences.`,
    sharePageCount ? sharePageDeleteNotice(sharePageCount) : '',
    'This action cannot be undone.',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant='outline'
            size='sm'
            className='shadow-none'
            disabled={isPending}
          >
            Actions
            <ChevronDownIcon className='size-4' />
          </Button>
        </DropdownMenuTrigger>

        <DropdownMenuContent align='end'>
          {canDuplicate && (
            <DropdownMenuItem disabled={isPending} onSelect={handleDuplicate}>
              Duplicate
            </DropdownMenuItem>
          )}

          {profile.status === ProfileStatus.PUBLISHED && (
            <DropdownMenuItem disabled={isPending} onSelect={requestUnpublish}>
              Unpublish
            </DropdownMenuItem>
          )}

          {profile.status !== ProfileStatus.ARCHIVED && (
            <DropdownMenuItem disabled={isPending} onSelect={requestArchive}>
              Archive
            </DropdownMenuItem>
          )}

          {hasItemsAboveDelete && <DropdownMenuSeparator />}

          <DropdownMenuItem
            variant='destructive'
            disabled={isPending}
            onSelect={() => setConfirmation('delete')}
          >
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <ConfirmDialog
        open={confirmation === 'unpublish'}
        onOpenChange={handleConfirmationOpenChange}
        title='Unpublish profile'
        description={sharePageRemovalNotice(sharePageCount)}
        confirmLabel='Unpublish'
        pendingLabel='Unpublishing…'
        confirmVariant='default'
        isPending={isPending}
        onConfirm={handleUnpublish}
      />

      <ConfirmDialog
        open={confirmation === 'archive'}
        onOpenChange={handleConfirmationOpenChange}
        title='Archive profile'
        description={sharePageRemovalNotice(sharePageCount)}
        confirmLabel='Archive'
        pendingLabel='Archiving…'
        confirmVariant='default'
        isPending={isPending}
        onConfirm={handleArchive}
      />

      <ConfirmDialog
        open={confirmation === 'delete'}
        onOpenChange={handleConfirmationOpenChange}
        title='Delete profile'
        description={deleteDescription}
        confirmLabel='Delete profile'
        pendingLabel='Deleting…'
        confirmVariant='destructive'
        isPending={isPending}
        onConfirm={handleDelete}
      />
    </>
  );
};
