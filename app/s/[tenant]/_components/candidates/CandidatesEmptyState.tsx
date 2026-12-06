'use client';

import { Button } from '@/components/ui/button';
import { CandidateStatus } from '@/lib/data/candidates/candidateTypes';

interface CandidatesEmptyStateProps {
  search: string;
  status?: CandidateStatus;
  onClearSearch: () => void;
}

export const CandidatesEmptyState = ({
  search,
  status,
  onClearSearch,
}: CandidatesEmptyStateProps) => {
  if (!search) return 'No results.';

  return (
    <div className='flex flex-col items-center gap-2 whitespace-normal'>
      <p className='wrap-anywhere'>
        No {status ? `${status.toLowerCase()} ` : ''}candidates match “{search}”
      </p>
      <Button variant='outline' size='sm' onClick={onClearSearch}>
        Clear search
      </Button>
    </div>
  );
};
