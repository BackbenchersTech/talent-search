'use client';

import { CandidatesSearch } from '@/app/s/[tenant]/_components/candidates/CandidatesSearch';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { DialogFooter } from '@/components/ui/dialog';
import {
  searchSharePageProfiles,
  updateSharePageProfiles,
} from '@/lib/data/sharePages/actions';
import {
  SelectableSharePageProfile,
  SelectableSharePageProfilesPage,
} from '@/lib/data/sharePages/sharePageTypes';
import { cn } from '@/lib/utils/cn';
import { useEffect, useState, useTransition } from 'react';
import { toast } from 'sonner';

const profilesLabel = (count: number) =>
  `${count} ${count === 1 ? 'profile' : 'profiles'}`;

const showUpdateResult = ({
  added,
  removed,
  skipped,
}: {
  added: number;
  removed: number;
  skipped: number;
}) => {
  const parts: string[] = [];
  if (added) parts.push(`added ${profilesLabel(added)}`);
  if (removed) parts.push(`removed ${profilesLabel(removed)}`);
  if (skipped) parts.push(`failed to add ${profilesLabel(skipped)}`);

  if (!parts.length) {
    toast.info('No changes were made');
    return;
  }

  const last = parts.pop()!;
  const sentence = parts.length ? `${parts.join(', ')} and ${last}` : last;
  const message = `${sentence[0].toUpperCase()}${sentence.slice(1)}`;

  if (!added && !removed) {
    toast.error(message);
  } else if (skipped) {
    toast.warning(message);
  } else {
    toast.success(message);
  }
};

interface ProfileRowProps {
  profile: SelectableSharePageProfile;
  isChecked: boolean;
  onCheckedChange: (isChecked: boolean) => void;
}

const ProfileRow = ({ profile, isChecked, onCheckedChange }: ProfileRowProps) => (
  <li>
    <label className='flex cursor-pointer items-center gap-3 px-4 py-3 hover:bg-gray-50'>
      <Checkbox checked={isChecked} onCheckedChange={onCheckedChange} />

      <div className='flex min-w-0 flex-1 flex-col'>
        <span className='truncate font-medium'>{profile.title}</span>
        <span className='truncate text-sm text-gray-600'>{profile.candidateName}</span>
      </div>

      <span className='shrink-0 text-sm text-gray-500'>Ref: {profile.refCode}</span>
    </label>
  </li>
);

interface LoadedProfiles {
  search: string;
  page?: SelectableSharePageProfilesPage;
  error?: string;
}

interface ManageSharePageProfilesPickerProps {
  sharePageId: string;
  onClose: () => void;
}

/**
 * Separate from the dialog so that closing it discards the search and the selection
 * (Radix unmounts the content).
 */
export const ManageSharePageProfilesPicker = ({
  sharePageId,
  onClose,
}: ManageSharePageProfilesPickerProps) => {
  const [search, setSearch] = useState('');
  const [loaded, setLoaded] = useState<LoadedProfiles | null>(null);
  const [addIds, setAddIds] = useState<string[]>([]);
  const [removeIds, setRemoveIds] = useState<string[]>([]);
  const [isLoadingMore, startLoadMore] = useTransition();
  const [isSaving, startSave] = useTransition();

  useEffect(() => {
    let cancelled = false;

    searchSharePageProfiles(sharePageId, search, 0)
      .then((page) => {
        if (cancelled) return;

        setLoaded('error' in page ? { search, error: page.error } : { search, page });
      })
      .catch(() => {
        if (!cancelled) {
          setLoaded({ search, error: 'Failed to load the profiles. Try again.' });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [sharePageId, search]);

  // results for an earlier search stay on screen until the new ones arrive
  const isLoading = loaded?.search !== search;
  const profiles = loaded?.page?.profiles ?? [];

  const hasChanges = addIds.length > 0 || removeIds.length > 0;

  const isChecked = ({ id, onPage }: SelectableSharePageProfile) =>
    onPage ? !removeIds.includes(id) : addIds.includes(id);

  const handleCheckedChange = (
    { id, onPage }: SelectableSharePageProfile,
    checked: boolean,
  ) => {
    // a profile on the page changes when it is unticked, any other when it is ticked
    const setIds = onPage ? setRemoveIds : setAddIds;
    const isListed = onPage ? !checked : checked;

    setIds((current) =>
      isListed ? [...current, id] : current.filter((listedId) => listedId !== id),
    );
  };

  const handleLoadMore = () => {
    startLoadMore(async () => {
      const next = await searchSharePageProfiles(sharePageId, search, profiles.length);

      if ('error' in next) {
        toast.error(next.error);
        return;
      }

      setLoaded((current) =>
        current?.search === search && current.page
          ? {
              search,
              page: {
                profiles: [...current.page.profiles, ...next.profiles],
                hasMore: next.hasMore,
              },
            }
          : current,
      );
    });
  };

  const handleSave = () => {
    startSave(async () => {
      const result = await updateSharePageProfiles(sharePageId, {
        add: addIds,
        remove: removeIds,
      });

      if ('error' in result) {
        toast.error(result.error);
        return;
      }

      showUpdateResult(result);
      onClose();
    });
  };

  return (
    <div className='grid gap-4'>
      <CandidatesSearch search={search} onSearchChange={setSearch} />

      {loaded?.error ? (
        <p className='text-destructive text-sm'>{loaded.error}</p>
      ) : !loaded ? (
        <p className='text-sm text-gray-500'>Loading…</p>
      ) : profiles.length === 0 && !isLoading ? (
        <p className='rounded-md border border-dashed p-6 text-center text-sm text-gray-600'>
          {search
            ? 'No published profiles match your search.'
            : 'You have no published profiles yet. Publish a profile to add it here.'}
        </p>
      ) : (
        <div
          className={cn(
            'max-h-[min(24rem,50dvh)] overflow-y-auto rounded-md border',
            isLoading && 'opacity-60',
          )}
        >
          <ul className='divide-y'>
            {profiles.map((profile) => (
              <ProfileRow
                key={profile.id}
                profile={profile}
                isChecked={isChecked(profile)}
                onCheckedChange={(checked) => handleCheckedChange(profile, checked)}
              />
            ))}
          </ul>

          {loaded.page?.hasMore && (
            <div className='flex justify-center border-t p-3'>
              <Button
                variant='outline'
                size='sm'
                onClick={handleLoadMore}
                disabled={isLoadingMore || isLoading}
              >
                {isLoadingMore ? 'Loading…' : 'Load more'}
              </Button>
            </div>
          )}
        </div>
      )}

      <DialogFooter>
        {hasChanges && (
          <span className='text-sm text-gray-500 sm:mr-auto sm:self-center'>
            {[
              addIds.length && `Adding ${addIds.length}`,
              removeIds.length && `Removing ${removeIds.length}`,
            ]
              .filter((part) => !!part)
              .join(' · ')}
          </span>
        )}

        <Button variant='outline' onClick={onClose} disabled={isSaving}>
          Cancel
        </Button>

        <Button onClick={handleSave} disabled={!hasChanges || isSaving}>
          {isSaving ? 'Saving…' : 'Save changes'}
        </Button>
      </DialogFooter>
    </div>
  );
};
