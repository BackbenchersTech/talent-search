import { MapPinIcon } from '@heroicons/react/24/outline';

export const CandidateLocation = ({ location }: { location: string }) => (
  <span className='inline-flex items-center gap-1'>
    <MapPinIcon className='size-4' />

    {location}
  </span>
);
