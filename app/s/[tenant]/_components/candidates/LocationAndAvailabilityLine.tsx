import { formatAvailability } from '@/app/s/[tenant]/_utils/availability';
import { CandidateLocationAndAvailability } from '@/lib/data/candidates/candidateTypes';
import { MapPinIcon } from '@heroicons/react/24/outline';
import { ReactNode } from 'react';

const formatRelocation = (openToRelocation?: boolean) => {
  if (openToRelocation === undefined) return null;

  return openToRelocation ? 'Open to relocation' : 'Not open to relocation';
};

export const LocationAndAvailabilityLine = ({
  candidate,
  addAvailability,
}: {
  candidate: CandidateLocationAndAvailability;
  /** Shown while availability is empty; signed-in pages pass the control that sets it */
  addAvailability?: ReactNode;
}) => {
  const { city, state, country, openToRelocation, availableFrom } = candidate;

  const location = [city, state, country !== 'USA' && country].filter(Boolean).join(', ');
  const facts = [
    location,
    formatRelocation(openToRelocation),
    availableFrom && formatAvailability(availableFrom),
  ]
    .filter(Boolean)
    .join(' · ');

  const showAddAvailability = !availableFrom && Boolean(addAvailability);

  if (!facts && !showAddAvailability) return null;

  return (
    <div className='flex flex-wrap items-center gap-1 text-gray-600'>
      <MapPinIcon className='size-4' />

      <span className='text-sm'>{facts}</span>

      {showAddAvailability && (
        <>
          {facts && <span>·</span>}

          {addAvailability}
        </>
      )}
    </div>
  );
};
