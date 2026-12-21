import { UsersIcon } from '@heroicons/react/24/outline';
import { ReactNode } from 'react';

interface ExploreEmptyStateProps {
  title: string;
  description: string;
  children?: ReactNode;
}

export const ExploreEmptyState = ({
  title,
  description,
  children,
}: ExploreEmptyStateProps) => (
  <div className='flex flex-1 flex-col items-center justify-center gap-1 text-center'>
    <UsersIcon className='mb-2 size-8 text-gray-600' />

    <p className='font-semibold'>{title}</p>

    <p className='text-sm text-gray-600'>{description}</p>

    {children && <div className='mt-3'>{children}</div>}
  </div>
);
