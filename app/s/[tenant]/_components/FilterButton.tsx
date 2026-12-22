'use client';

import { Button } from '@/components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from '@/components/ui/popover';
import { cn } from '@/lib/utils/cn';
import { ChevronDownIcon, XMarkIcon } from '@heroicons/react/24/outline';
import { ReactNode, useRef } from 'react';

interface FilterButtonProps {
  // heads the popover and names the clear button, as in "Clear maximum hourly rate filter"
  // (it doesn't show as the heading when isTitleHidden is set)
  title: string;
  // for a popover whose content already says what it is; the title stays for screen readers
  isTitleHidden?: boolean;
  // what the button says, which can show the chosen value
  label: string;
  isApplied: boolean;
  onClear: () => void;
  // the popover's content
  children: ReactNode;
}

export const FilterButton = ({
  title,
  isTitleHidden,
  label,
  isApplied,
  onClear,
  children,
}: FilterButtonProps) => {
  const buttonRef = useRef<HTMLDivElement>(null);

  return (
    <div ref={buttonRef} className='inline-flex'>
      <Popover>
        <PopoverTrigger
          render={
            <Button
              variant={isApplied ? 'secondary' : 'outline'}
              className={cn(isApplied && 'rounded-r-none pr-1 pl-3')}
            />
          }
        >
          {label}
          {!isApplied && <ChevronDownIcon className='size-4 opacity-60' />}
        </PopoverTrigger>

        {/* Anchored to the whole button, X included, and aligned to its end, since the
            filters sit at the right of the page and the text grows toward the start;
            it stays aligned to the end when they wrap below the search and start at
            the left */}
        <PopoverContent anchor={buttonRef} align='end' className='w-72 p-3'>
          <PopoverTitle className={cn('px-0 pt-0', isTitleHidden && 'sr-only')}>
            {title}
          </PopoverTitle>

          {children}
        </PopoverContent>
      </Popover>

      {isApplied && (
        <Button
          variant='secondary'
          className='rounded-l-none px-2 has-[>svg]:px-2'
          aria-label={`Clear ${title.toLowerCase()} filter`}
          onClick={onClear}
        >
          <XMarkIcon className='size-4' />
        </Button>
      )}
    </div>
  );
};
