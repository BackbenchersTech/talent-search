'use client';

import { FilterButton } from '@/app/s/[tenant]/_components/FilterButton';
import { Input } from '@/components/ui/input';

interface MinYearsFilterProps {
  value: string;
  minYears?: number;
  onChange: (value: string) => void;
}

export const MinYearsFilter = ({ value, minYears, onChange }: MinYearsFilterProps) => {
  const isApplied = minYears !== undefined;

  return (
    <FilterButton
      title='Minimum years of experience'
      label={isApplied ? `${minYears}+ years` : 'Min experience'}
      isApplied={isApplied}
      onClear={() => onChange('')}
    >
      <Input
        inputMode='numeric'
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, ''))}
        placeholder='e.g. 5'
        aria-label='Minimum years of experience'
      />
    </FilterButton>
  );
};
