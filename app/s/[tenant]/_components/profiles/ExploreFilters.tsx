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
import { cn } from '@/lib/utils/cn';
import { Ref } from 'react';
import { AvailableByFilter } from './AvailableByFilter';
import { MaxBillRateFilter } from './MaxBillRateFilter';
import { MinYearsFilter } from './MinYearsFilter';
import { OpenToRelocationFilter } from './OpenToRelocationFilter';

interface ExploreFiltersProps {
  filters: ExploreFilterValues;
  onChange: (filters: ExploreFilterValues) => void;
  // wrapped onto its own line under the search box
  isBelowSearch: boolean;
  ref?: Ref<HTMLDivElement>;
}

export const ExploreFilters = ({
  filters,
  onChange,
  isBelowSearch,
  ref,
}: ExploreFiltersProps) => (
  <div
    ref={ref}
    className={cn(
      'flex flex-wrap items-center gap-2',
      isBelowSearch ? 'grow' : 'ml-auto',
    )}
  >
    {/* First: it grows the right-aligned group leftward, so no filter moves; below the
        search box it is last, at the right end of the line */}
    {hasFilters(filters) && (
      <Button
        variant='ghost'
        className={cn(isBelowSearch && 'order-last')}
        onClick={() => onChange(NO_FILTERS)}
      >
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
