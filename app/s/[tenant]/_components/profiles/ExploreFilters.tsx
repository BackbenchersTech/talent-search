'use client';

import {
  ExploreFilterValues,
  getAvailableBy,
  getMaxBillRate,
  getMinYears,
  hasFilters,
  NO_FILTERS,
} from '@/app/s/[tenant]/_utils/exploreFilters';
import { Button } from '@/components/ui/button';
import { AvailableByFilter } from './AvailableByFilter';
import { MaxBillRateFilter } from './MaxBillRateFilter';
import { MinYearsFilter } from './MinYearsFilter';
import { OpenToRelocationFilter } from './OpenToRelocationFilter';

interface ExploreFiltersProps {
  filters: ExploreFilterValues;
  onChange: (filters: ExploreFilterValues) => void;
}

export const ExploreFilters = ({ filters, onChange }: ExploreFiltersProps) => (
  <div className='ml-auto flex flex-wrap items-center gap-2'>
    {/* First: it grows the right-aligned group leftward, so no filter moves */}
    {hasFilters(filters) && (
      <Button variant='ghost' onClick={() => onChange(NO_FILTERS)}>
        Clear all
      </Button>
    )}

    <MaxBillRateFilter
      value={filters.maxBillRate}
      maxBillRate={getMaxBillRate(filters)}
      onChange={(maxBillRate) => onChange({ ...filters, maxBillRate })}
    />

    <AvailableByFilter
      value={filters.availableBy}
      availableBy={getAvailableBy(filters)}
      onChange={(availableBy) => onChange({ ...filters, availableBy })}
    />

    <MinYearsFilter
      value={filters.minYears}
      minYears={getMinYears(filters)}
      onChange={(minYears) => onChange({ ...filters, minYears })}
    />

    <OpenToRelocationFilter
      isOn={filters.openToRelocation}
      onChange={(openToRelocation) => onChange({ ...filters, openToRelocation })}
    />
  </div>
);
