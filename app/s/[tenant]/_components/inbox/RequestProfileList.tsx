'use client';

import { DecisionStatusBadge } from '@/app/s/[tenant]/_components/review/DecisionStatusBadge';
import { RequestProfile } from '@/lib/data/requests/requestTypes';
import { tenantPath } from '@/lib/tenancy/paths';
import Link from 'next/link';
import { useParams } from 'next/navigation';

const RequestProfileName = ({ title, profile }: RequestProfile) => {
  const { tenant } = useParams<{ tenant: string }>();

  if (!profile) {
    return (
      <div className='flex min-w-0 flex-col'>
        <span className='truncate font-medium'>{title}</span>
        <span className='text-gray-500'>No longer available</span>
      </div>
    );
  }

  return (
    <Link
      href={tenantPath(
        tenant,
        `/candidates/${profile.candidateId}/profiles/${profile.id}`,
      )}
      className='group flex min-w-0 flex-col'
    >
      <span className='truncate font-medium underline-offset-2 group-hover:underline'>
        {title}
      </span>
      <span className='truncate text-gray-600'>{profile.candidateName}</span>
    </Link>
  );
};

export const RequestProfileList = ({ profiles }: { profiles: RequestProfile[] }) => (
  <ul className='divide-y rounded-md border'>
    {profiles.map((profile) => (
      <li key={profile.id} className='flex items-center justify-between gap-4 px-3 py-2'>
        <RequestProfileName {...profile} />

        {profile.decision && <DecisionStatusBadge decision={profile.decision} />}
      </li>
    ))}
  </ul>
);
