'use client';

import { Pagination } from '@/app/s/[tenant]/_components/Pagination';
import { ExploreSearch } from '@/app/s/[tenant]/_components/profiles/ExploreSearch';
import { ProfileCard } from '@/app/s/[tenant]/_components/profiles/ProfileCard';
import { ProfileGrid } from '@/app/s/[tenant]/_components/profiles/ProfileGrid';
import { ProfileCardData } from '@/lib/data/profiles/profileTypes';
import { useRef, useState } from 'react';

const PAGE_SIZE = 15;

interface ExploreProfilesProps {
  profiles: ProfileCardData[];
}

export const ExploreProfiles = ({ profiles }: ExploreProfilesProps) => {
  const [selectedPage, setSelectedPage] = useState(1);
  const listRef = useRef<HTMLDivElement>(null);

  const totalPages = Math.max(1, Math.ceil(profiles.length / PAGE_SIZE));
  // opening a profile reloads the list, which can come back shorter
  const page = Math.min(selectedPage, totalPages);

  const changePage = (nextPage: number) => {
    setSelectedPage(nextPage);
    listRef.current?.scrollIntoView();
  };

  return (
    <>
      <div className='mt-5 w-full max-w-[500px]'>
        <ExploreSearch />
      </div>

      <div ref={listRef} className='mt-6 w-full scroll-mt-6'>
        <ProfileGrid>
          {profiles.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((p) => (
            <ProfileCard
              key={p.id}
              profileWithCandidate={p}
              href={`?profileId=${p.id}`}
            />
          ))}
        </ProfileGrid>

        {profiles.length > 0 && (
          <div className='mt-8'>
            <Pagination
              page={page}
              pageSize={PAGE_SIZE}
              total={profiles.length}
              totalPages={totalPages}
              itemsLabel='profiles'
              onPageChange={changePage}
            />
          </div>
        )}
      </div>
    </>
  );
};
