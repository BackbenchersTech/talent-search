'use client';

import { formatAvailability } from '@/app/s/[tenant]/_utils/availability';
import { formatBillRate } from '@/app/s/[tenant]/_utils/billRate';
import { Profile, ProfileCardData } from '@/lib/data/profiles/profileTypes';
import { cn } from '@/lib/utils/cn';
import { ArrowUpRightIcon } from '@heroicons/react/24/outline';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { ProfileCardSkills } from './ProfileCardSkills';
import { ProfileStatusBadge } from './ProfileStatusBadge';

interface ProfileCardProps {
  profileWithCandidate: ProfileCardData & Partial<Pick<Profile, 'status'>>;
  href: string;
  showStatus?: boolean;
  // Only passed on a share page that shows names
  candidateName?: string;
  // A recipient's decision on a share page
  badge?: ReactNode;
}

export const ProfileCard = ({
  profileWithCandidate,
  href,
  showStatus = false,
  candidateName,
  badge,
}: ProfileCardProps) => {
  const {
    title,
    status,
    skills,
    yearsOfExperience,
    candidate: { city, state, country, availableFrom },
  } = profileWithCandidate;
  const billRate = formatBillRate(profileWithCandidate);
  const location = [city, state, country].filter((x) => !!x).join(', ');
  const details = [
    yearsOfExperience > 0 &&
      `${yearsOfExperience} ${yearsOfExperience === 1 ? 'yr' : 'yrs'} exp`,
    location,
    availableFrom && formatAvailability(availableFrom, { short: true }),
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <Link
      href={href}
      className='group block rounded-md bg-white p-3 shadow ring-1 ring-gray-200 transition-all hover:bg-gray-100/70 hover:shadow-md hover:ring-2 hover:ring-gray-600 active:shadow-none'
    >
      <article className='relative flex h-full flex-col p-1'>
        {showStatus && status && (
          <section className='mb-0.5'>
            <ProfileStatusBadge status={status} />
          </section>
        )}

        {badge && <div className='mb-0.5 empty:hidden'>{badge}</div>}

        <section
          className={cn('flex items-center gap-2', candidateName ? 'mb-0.5' : 'mb-2')}
        >
          <h2 className='line-clamp-1 pe-2 font-medium group-hover:max-w-[75%]'>
            {candidateName || title}
          </h2>
        </section>

        {candidateName && (
          <p className='mb-2 line-clamp-1 pe-2 text-sm text-gray-500 group-hover:max-w-[75%]'>
            {title}
          </p>
        )}

        {/* absolute positioned view CTA */}
        <p className='absolute top-0 right-2 flex items-center gap-1 rounded-md bg-gray-50/50 px-2 py-4 text-sm text-black opacity-0 backdrop-blur-sm group-hover:opacity-100 group-focus:opacity-100'>
          View
          <ArrowUpRightIcon className='size-3' />
        </p>

        {billRate && <p className='text-[15px] text-gray-600'>{`${billRate} / hour`}</p>}

        <div className='mt-auto pt-8'>
          {details && <p className='text-sm text-gray-500'>{details}</p>}

          <ProfileCardSkills skills={skills} />
        </div>
      </article>
    </Link>
  );
};
