'use client';

import { FilterButton } from '@/app/s/[tenant]/_components/FilterButton';
import { Input } from '@/components/ui/input';

interface MaxBillRateFilterProps {
  value: string;
  maxBillRate?: number;
  onChange: (value: string) => void;
}

export const MaxBillRateFilter = ({
  value,
  maxBillRate,
  onChange,
}: MaxBillRateFilterProps) => {
  const isApplied = maxBillRate !== undefined;

  return (
    <FilterButton
      title='Maximum hourly rate'
      label={isApplied ? `Up to $${maxBillRate} / hour` : 'Max hourly rate'}
      isApplied={isApplied}
      onClear={() => onChange('')}
    >
      <Input
        inputMode='numeric'
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, ''))}
        placeholder='e.g. 90'
        aria-label='Maximum hourly rate'
      />
    </FilterButton>
  );
};
