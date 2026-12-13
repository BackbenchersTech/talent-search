'use client';

import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ChevronDownIcon, XMarkIcon } from '@heroicons/react/24/outline';

export interface StatusFilterOption<T extends string> {
  value: T;
  label: string;
}

interface StatusFilterProps<T extends string> {
  options: StatusFilterOption<T>[];
  status?: T;
  onStatusChange: (status: T | undefined) => void;
}

export const StatusFilter = <T extends string>({
  options,
  status,
  onStatusChange,
}: StatusFilterProps<T>) => {
  const isActive = status !== undefined;
  const activeLabel = options.find((option) => option.value === status)?.label;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant={isActive ? 'secondary' : 'outline'}
          aria-label={
            isActive
              ? `Status filter: ${activeLabel}, activate to clear`
              : 'Filter by status'
          }
        >
          Status
          {isActive ? (
            // span (not svg) so the click lands — Button base styles disable svg pointer events
            <span
              role='button'
              tabIndex={0}
              className='flex cursor-pointer items-center rounded-sm hover:bg-black/10'
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onStatusChange(undefined);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  e.stopPropagation();
                  onStatusChange(undefined);
                }
              }}
            >
              <XMarkIcon className='size-4' aria-hidden='true' />
              <span className='sr-only'>Clear status filter</span>
            </span>
          ) : (
            <ChevronDownIcon className='size-4 opacity-60' />
          )}
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align='start'>
        <DropdownMenuRadioGroup
          value={status}
          onValueChange={(next) =>
            onStatusChange(
              next === status
                ? undefined
                : options.find((option) => option.value === next)?.value,
            )
          }
        >
          {options.map((option) => (
            <DropdownMenuRadioItem
              key={option.value}
              value={option.value}
              aria-label={`Filter by ${option.label.toLowerCase()}`}
            >
              {option.label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
