'use client';

import { Button } from '@/components/ui/button';
import { ChevronLeftIcon, ChevronRightIcon } from '@heroicons/react/24/outline';

type PageItem = number | 'startGap' | 'endGap';

// a fixed number of items once pages collapse, so the buttons don't shift while paging
const getPageItems = (page: number, totalPages: number): PageItem[] => {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  if (page <= 4) {
    return [1, 2, 3, 4, 5, 'endGap', totalPages];
  }
  if (page >= totalPages - 3) {
    const lastFive = Array.from({ length: 5 }, (_, i) => totalPages - 4 + i);
    return [1, 'startGap', ...lastFive];
  }
  return [1, 'startGap', page - 1, page, page + 1, 'endGap', totalPages];
};

interface PaginationProps {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  itemsLabel?: string;
  onPageChange: (page: number) => void;
  disabled?: boolean;
}

export const Pagination = ({
  page,
  pageSize,
  total,
  totalPages,
  itemsLabel,
  onPageChange,
  disabled = false,
}: PaginationProps) => {
  const goTo = (nextPage: number) => onPageChange(nextPage);

  const start = (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, total);

  return (
    <div className='flex flex-wrap items-center justify-between gap-2'>
      {itemsLabel && (
        <span className='text-muted-foreground text-sm'>
          Showing {start}-{end} of {total} {itemsLabel}
        </span>
      )}

      {totalPages > 1 && (
        <div className='flex flex-wrap items-center gap-1'>
          <Button
            variant='outline'
            size='icon-sm'
            disabled={disabled || page === 1}
            onClick={() => goTo(page - 1)}
          >
            <span className='sr-only'>Previous page</span>
            <ChevronLeftIcon className='size-4' />
          </Button>

          {getPageItems(page, totalPages).map((item) =>
            typeof item === 'number' ? (
              <Button
                key={item}
                variant={item === page ? 'default' : 'outline'}
                size='icon-sm'
                disabled={disabled}
                onClick={() => goTo(item)}
              >
                {item}
              </Button>
            ) : (
              <span
                key={item}
                aria-hidden='true'
                className='text-muted-foreground flex size-8 items-center justify-center text-sm'
              >
                …
              </span>
            ),
          )}

          <Button
            variant='outline'
            size='icon-sm'
            disabled={disabled || page === totalPages}
            onClick={() => goTo(page + 1)}
          >
            <span className='sr-only'>Next page</span>
            <ChevronRightIcon className='size-4' />
          </Button>
        </div>
      )}
    </div>
  );
};
