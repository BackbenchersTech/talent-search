'use client';

import { formatAvailability } from '@/app/s/[tenant]/_utils/availability';
import { formatBillRate } from '@/app/s/[tenant]/_utils/billRate';
import { ProfileWithCandidate } from '@/lib/data/profiles/profileTypes';
import { ArrowUpRightIcon } from '@heroicons/react/24/outline';
import Link from 'next/link';
import { ProfileCardSkills } from './ProfileCardSkills';
import { ProfileStatusBadge } from './ProfileStatusBadge';

interface ProfileCardProps {
  profileWithCandidate: ProfileWithCandidate;
  href: string;
  showStatus?: boolean;
}

export const ProfileCard = ({
  profileWithCandidate,
  href,
  showStatus = false,
}: ProfileCardProps) => {
  const {
    title,
    status,
    skills,
    candidate: { city, state, country, availableFrom },
  } = profileWithCandidate;
  const billRate = formatBillRate(profileWithCandidate);
  const location = [city, state, country].filter((x) => !!x).join(', ');

  return (
    <Link
      href={href}
      className='group block rounded-md bg-white p-3 shadow ring-1 ring-gray-200 transition-all hover:bg-gray-100/70 hover:shadow-md hover:ring-2 hover:ring-gray-600 active:shadow-none'
    >
      <article className='relative p-1'>
        {showStatus && (
          <section className='mb-0.5'>
            <ProfileStatusBadge status={status} />
          </section>
        )}

        <section className='mb-2 flex items-center gap-2'>
          <h2 className='line-clamp-1 pe-2 font-medium group-hover:max-w-[75%]'>
            {title}
          </h2>
        </section>

        {/* absolute positioned view CTA */}
        <p className='absolute top-0 right-2 flex items-center gap-1 rounded-md bg-gray-50/50 px-2 py-4 text-sm text-black opacity-0 backdrop-blur-sm group-hover:opacity-100 group-focus:opacity-100'>
          View
          <ArrowUpRightIcon className='size-3' />
        </p>

        {/* Rate */}
        {billRate && <p className='text-[15px] text-gray-600'>{`${billRate} / hour`}</p>}

        {/* Location */}
        {location && <p className='my-[2px] text-sm text-gray-500'>{location}</p>}

        {/* Availability */}
        {availableFrom && (
          <p className='text-sm text-gray-500'>{formatAvailability(availableFrom)}</p>
        )}

        <ProfileCardSkills skills={skills} />
      </article>
    </Link>
  );
};
