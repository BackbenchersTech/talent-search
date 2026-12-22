'use client';

import { Pagination } from '@/app/s/[tenant]/_components/Pagination';
import { ExploreEmptyState } from '@/app/s/[tenant]/_components/profiles/ExploreEmptyState';
import { ExploreFilters } from '@/app/s/[tenant]/_components/profiles/ExploreFilters';
import { ExploreSearch } from '@/app/s/[tenant]/_components/profiles/ExploreSearch';
import { ProfileCard } from '@/app/s/[tenant]/_components/profiles/ProfileCard';
import { ProfileGrid } from '@/app/s/[tenant]/_components/profiles/ProfileGrid';
import { ContactUsDialog } from '@/app/s/[tenant]/_components/requests/ContactUsDialog';
import {
  ExploreFilterValues,
  filterExploreProfiles,
  NO_FILTERS,
} from '@/app/s/[tenant]/_utils/exploreFilters';
import { createExploreSearch } from '@/app/s/[tenant]/_utils/exploreSearch';
import { Button } from '@/components/ui/button';
import { ExploreProfile } from '@/lib/data/profiles/profileTypes';
import { useLayoutEffect, useMemo, useRef, useState } from 'react';

const MIN_PAGE_SIZE = 15;
const MIN_ROWS = 4;

interface ExploreProfilesProps {
  profiles: ExploreProfile[];
  isProfileOpen: boolean;
}

export const ExploreProfiles = ({ profiles, isProfileOpen }: ExploreProfilesProps) => {
  // the first card shown rather than the page number, so a resize keeps it on screen
  const [firstIndex, setFirstIndex] = useState(0);
  const [columns, setColumns] = useState(1);
  const listRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);
  const filtersRef = useRef<HTMLDivElement>(null);
  const [areFiltersBelowSearch, setAreFiltersBelowSearch] = useState(false);
  const [searchText, setSearchText] = useState('');
  const search = useMemo(() => createExploreSearch(profiles), [profiles]);
  const [filters, setFilters] = useState(NO_FILTERS);
  const results = useMemo(
    () => filterExploreProfiles(search(searchText), filters),
    [search, searchText, filters],
  );

  // Not measured while a profile is open: the list narrows then, and the clicked card
  // could move to another page. A layout effect, so it stops before that is observed.
  useLayoutEffect(() => {
    const grid = gridRef.current;
    if (!grid || isProfileOpen) return;

    const observer = new ResizeObserver(() => {
      setColumns(getComputedStyle(grid).gridTemplateColumns.split(' ').length);
    });
    observer.observe(grid);

    return () => observer.disconnect();
  }, [isProfileOpen]);

  // CSS can't say whether a flex item wrapped, so measure it
  useLayoutEffect(() => {
    const search = searchRef.current;
    const filters = filtersRef.current;
    if (!search || !filters) return;

    const measure = () => {
      setAreFiltersBelowSearch(
        filters.getBoundingClientRect().top >= search.getBoundingClientRect().bottom,
      );
    };
    measure();

    const observer = new ResizeObserver(measure);
    observer.observe(search);
    observer.observe(filters);

    return () => observer.disconnect();
  }, []);

  const pageSize = columns * Math.max(MIN_ROWS, Math.ceil(MIN_PAGE_SIZE / columns));
  const totalPages = Math.max(1, Math.ceil(results.length / pageSize));
  // opening a profile reloads the list, which can come back shorter
  const page = Math.min(Math.floor(firstIndex / pageSize) + 1, totalPages);

  const changePage = (nextPage: number) => {
    setFirstIndex((nextPage - 1) * pageSize);
    listRef.current?.scrollIntoView();
  };

  const changeSearch = (text: string) => {
    setSearchText(text);
    setFirstIndex(0);
  };

  const changeFilters = (nextFilters: ExploreFilterValues) => {
    setFilters(nextFilters);
    setFirstIndex(0);
  };

  return (
    <>
      <div className='mt-5 flex w-full flex-wrap items-center gap-2'>
        <div ref={searchRef} className='max-w-[500px] min-w-60 flex-1'>
          <ExploreSearch value={searchText} onSearch={changeSearch} />
        </div>

        <ExploreFilters
          ref={filtersRef}
          isBelowSearch={areFiltersBelowSearch}
          filters={filters}
          onChange={changeFilters}
        />
      </div>

      <div ref={listRef} className='mt-6 flex w-full flex-1 scroll-mt-6 flex-col'>
        <ProfileGrid ref={gridRef}>
          {results.slice((page - 1) * pageSize, page * pageSize).map((p) => (
            <ProfileCard
              key={p.id}
              profileWithCandidate={p}
              href={`?profileId=${p.id}`}
            />
          ))}
        </ProfileGrid>

        {results.length === 0 && (
          <ExploreEmptyState
            title='No candidates found'
            description="Don't see what you need? Contact us to find the perfect match."
          >
            <ContactUsDialog>
              <Button>Contact us</Button>
            </ContactUsDialog>
          </ExploreEmptyState>
        )}

        {totalPages > 1 && (
          <div className='mt-8 flex justify-center'>
            <Pagination
              page={page}
              pageSize={pageSize}
              total={results.length}
              totalPages={totalPages}
              onPageChange={changePage}
            />
          </div>
        )}
      </div>
    </>
  );
};
