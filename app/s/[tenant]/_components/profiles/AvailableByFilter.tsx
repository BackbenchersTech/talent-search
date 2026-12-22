'use client';

import { FilterButton } from '@/app/s/[tenant]/_components/FilterButton';
import {
  AVAILABILITY_PICKS,
  formatDateValue,
} from '@/app/s/[tenant]/_utils/availability';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

interface AvailableByFilterProps {
  value: string;
  availableBy?: string;
  onChange: (value: string) => void;
}

export const AvailableByFilter = ({
  value,
  availableBy,
  onChange,
}: AvailableByFilterProps) => {
  const isApplied = availableBy !== undefined;

  return (
    <FilterButton
      title='Available by'
      label={isApplied ? `Available by ${formatDateValue(availableBy)}` : 'Available by'}
      isApplied={isApplied}
      onClear={() => onChange('')}
    >
      <div className='flex flex-col gap-2'>
        <Input
          type='date'
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-label='Available by'
        />

        <div className='flex flex-wrap gap-2'>
          {AVAILABILITY_PICKS.map(({ label, getDate }) => (
            <Button
              key={label}
              variant='outline'
              size='sm'
              onClick={() => onChange(getDate())}
            >
              {label}
            </Button>
          ))}
        </div>
      </div>
    </FilterButton>
  );
};
