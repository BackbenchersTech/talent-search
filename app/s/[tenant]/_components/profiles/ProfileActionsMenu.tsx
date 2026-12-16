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
  setProfileStatus,
} from '@/lib/data/profiles/actions';
import { Profile, ProfileStatus } from '@/lib/data/profiles/profileTypes';
import { ChevronDownIcon } from '@heroicons/react/24/outline';
import { useParams, useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { toast } from 'sonner';
import { tenantPath } from '@/lib/tenancy/paths';

interface ProfileActionsMenuProps {
  profile: Profile;
}

export const ProfileActionsMenu = ({ profile }: ProfileActionsMenuProps) => {
  const router = useRouter();
  const { tenant } = useParams<{ tenant: string }>();
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const run = (fn: () => Promise<{ error?: string }>, successToast: string) => {
    startTransition(async () => {
      const result = await fn();

      if (result.error) {
        toast.error(result.error);
        return;
      }

      toast.success(successToast);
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
          <DropdownMenuItem disabled={isPending} onSelect={handleDuplicate}>
            Duplicate
          </DropdownMenuItem>

          {profile.status === ProfileStatus.PUBLISHED && (
            <DropdownMenuItem disabled={isPending} onSelect={handleUnpublish}>
              Unpublish
            </DropdownMenuItem>
          )}

          {profile.status !== ProfileStatus.ARCHIVED && (
            <DropdownMenuItem disabled={isPending} onSelect={handleArchive}>
              Archive
            </DropdownMenuItem>
          )}

          <DropdownMenuSeparator />

          <DropdownMenuItem
            variant='destructive'
            disabled={isPending}
            onSelect={() => setIsConfirmOpen(true)}
          >
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={isConfirmOpen} onOpenChange={setIsConfirmOpen}>
        <DialogContent className='sm:max-w-[425px]' showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>Delete profile</DialogTitle>
            <DialogDescription>
              This permanently deletes &lsquo;{profile.title}&rsquo; and its experiences.
              This action cannot be undone.
            </DialogDescription>
          </DialogHeader>

          <DialogFooter>
            <DialogClose asChild>
              <Button variant='outline' disabled={isPending}>
                Cancel
              </Button>
            </DialogClose>

            <Button variant='destructive' onClick={handleDelete} disabled={isPending}>
              {isPending ? 'Deleting…' : 'Delete profile'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};
