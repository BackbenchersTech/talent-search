'use client';

import {
  ExploreFilterValues,
  getMaxBillRate,
  hasFilters,
  NO_FILTERS,
} from '@/app/s/[tenant]/_utils/exploreFilters';
import { Button } from '@/components/ui/button';
import { MaxBillRateFilter } from './MaxBillRateFilter';

interface ExploreFiltersProps {
  filters: ExploreFilterValues;
  onChange: (filters: ExploreFilterValues) => void;
}

export const ExploreFilters = ({ filters, onChange }: ExploreFiltersProps) => (
  <div className='ml-auto flex items-center gap-2'>
    <MaxBillRateFilter
      value={filters.maxBillRate}
      maxBillRate={getMaxBillRate(filters)}
      onChange={(maxBillRate) => onChange({ ...filters, maxBillRate })}
    />

    {hasFilters(filters) && (
      <Button variant='ghost' onClick={() => onChange(NO_FILTERS)}>
        Clear all
      </Button>
    )}
  </div>
);
