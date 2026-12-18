import { CandidateLocation } from '@/app/s/[tenant]/_components/candidates/CandidateLocation';
import { formatAvailability } from '@/app/s/[tenant]/_utils/availability';
import { CandidateLocationAndAvailability } from '@/lib/data/candidates/candidateTypes';
import { Fragment, ReactNode } from 'react';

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
    location && <CandidateLocation location={location} />,
    openToRelocation && 'Open to relocation',
    availableFrom ? formatAvailability(availableFrom) : addAvailability,
  ].filter(Boolean);

  if (facts.length === 0) return null;

  return (
    <div className='flex flex-wrap items-center gap-1 text-sm text-gray-600'>
      {facts.map((fact, index) => (
        <Fragment key={index}>
          {index > 0 && <span>·</span>}

          {fact}
        </Fragment>
      ))}
    </div>
  );
};
