import { ExploreProfile } from '@/lib/data/profiles/profileTypes';

// Kept as typed text so an input can show it as is
export type ExploreFilterValues = {
  maxBillRate: string;
};

export const NO_FILTERS: ExploreFilterValues = { maxBillRate: '' };

export const getMaxBillRate = ({ maxBillRate }: ExploreFilterValues) => {
  const limit = Number(maxBillRate);

  return limit > 0 ? limit : undefined;
};

export const hasFilters = (filters: ExploreFilterValues) =>
  getMaxBillRate(filters) !== undefined;

// A profile is within budget when the lowest rate it asks for fits under the limit,
// so $80-$120 stays for a limit of $90.
export const filterExploreProfiles = (
  profiles: ExploreProfile[],
  filters: ExploreFilterValues,
) => {
  const maxBillRate = getMaxBillRate(filters);

  if (maxBillRate === undefined) return profiles;

  return profiles.filter(
    ({ billRateMin }) => billRateMin !== undefined && billRateMin <= maxBillRate,
  );
};
