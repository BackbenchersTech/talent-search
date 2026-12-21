import { UsersIcon } from '@heroicons/react/24/outline';

interface ExploreEmptyStateProps {
  title: string;
  description: string;
}

export const ExploreEmptyState = ({ title, description }: ExploreEmptyStateProps) => (
  <div className='flex flex-1 flex-col items-center justify-center gap-1 text-center'>
    <UsersIcon className='mb-2 size-8 text-gray-600' />

    <p className='font-semibold'>{title}</p>

    <p className='text-sm text-gray-600'>{description}</p>
  </div>
);
