'use client';

import { Search } from '@/app/components/Search';
import { ShareProfilePageRow } from '@/app/s/[tenant]/_components/profiles/ShareProfilePageRow';
import {
  loadProfileSharePages,
  updateSharePageProfiles,
} from '@/lib/data/sharePages/actions';
import { ProfileSharePage } from '@/lib/data/sharePages/sharePageTypes';
import { Button } from '@/components/ui/button';
import { PlusIcon } from '@heroicons/react/24/outline';
import { useEffect, useId, useState } from 'react';
import { toast } from 'sonner';

const SEARCH_MIN_PAGES = 5;

interface LoadedPages {
  pages?: ProfileSharePage[];
  error?: string;
}

interface ShareProfilePagesProps {
  profileId: string;
  onNew: () => void;
}

export const ShareProfilePages = ({ profileId, onNew }: ShareProfilePagesProps) => {
  const headingId = useId();
  const [loaded, setLoaded] = useState<LoadedPages | null>(null);
  const [search, setSearch] = useState('');
  const [pendingIds, setPendingIds] = useState<string[]>([]);

  useEffect(() => {
    let cancelled = false;

    loadProfileSharePages(profileId)
      .then((result) => {
        if (cancelled) return;

        setLoaded('error' in result ? { error: result.error } : { pages: result });
      })
      .catch(() => {
        if (!cancelled) {
          setLoaded({ error: 'Failed to load the share pages. Try again.' });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [profileId]);

  const pages = loaded?.pages ?? [];
  const terms = search.trim().toLowerCase();
  const visiblePages = terms
    ? pages.filter(
        ({ title, slug }) =>
          title.toLowerCase().includes(terms) || slug.toLowerCase().includes(terms),
      )
    : pages;

  const handleCheckedChange = async (page: ProfileSharePage, isChecked: boolean) => {
    setPendingIds((ids) => [...ids, page.id]);

    try {
      const result = await updateSharePageProfiles(
        page.id,
        isChecked ? { add: [profileId], remove: [] } : { add: [], remove: [profileId] },
      );

      if ('error' in result) {
        toast.error(result.error);
        return;
      }

      if (isChecked && result.skipped) {
        toast.error('Only published profiles can be added to a share page.');
        return;
      }

      setLoaded((current) => ({
        pages: current?.pages?.map((item) =>
          item.id === page.id ? { ...item, hasProfile: isChecked } : item,
        ),
      }));
    } catch {
      toast.error('Failed to update the share page. Try again.');
    } finally {
      setPendingIds((ids) => ids.filter((id) => id !== page.id));
    }
  };

  return (
    <section aria-labelledby={headingId} className='flex flex-col gap-3 border-t pt-4'>
      <div className='flex items-center justify-between gap-2'>
        <h3 id={headingId} className='text-sm leading-none font-medium'>
          Add to a share page
        </h3>

        <Button type='button' variant='outline' size='sm' onClick={onNew}>
          <PlusIcon className='size-4' />
          New
        </Button>
      </div>

      {loaded?.error ? (
        <p className='text-destructive text-sm'>{loaded.error}</p>
      ) : !loaded ? (
        <p className='text-sm text-gray-500'>Loading…</p>
      ) : pages.length === 0 ? (
        <p className='rounded-md border border-dashed p-6 text-center text-sm text-gray-600'>
          <button
            type='button'
            className='cursor-pointer font-medium text-gray-900 underline'
            onClick={onNew}
          >
            Create your first share page
          </button>
        </p>
      ) : (
        <>
          {pages.length > SEARCH_MIN_PAGES && (
            <Search
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              onClear={() => setSearch('')}
              placeholder='Search share pages'
              aria-label='Search share pages'
            />
          )}

          {visiblePages.length === 0 ? (
            <p className='rounded-md border border-dashed p-6 text-center text-sm text-gray-600'>
              No share pages match your search.
            </p>
          ) : (
            <ul className='max-h-65 divide-y overflow-y-auto rounded-md border'>
              {visiblePages.map((page) => (
                <ShareProfilePageRow
                  key={page.id}
                  page={page}
                  isPending={pendingIds.includes(page.id)}
                  onCheckedChange={(isChecked) => handleCheckedChange(page, isChecked)}
                />
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
};
