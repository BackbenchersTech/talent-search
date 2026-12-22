import { ExploreProfile } from '@/lib/data/profiles/profileTypes';

// Kept as typed text so an input can show it as is, except relocation, which is a switch
export type ExploreFilterValues = {
  maxBillRate: string;
  availableBy: string;
  minYears: string;
  openToRelocation: boolean;
};

export const NO_FILTERS: ExploreFilterValues = {
  maxBillRate: '',
  availableBy: '',
  minYears: '',
  openToRelocation: false,
};

export const getMaxBillRate = ({ maxBillRate }: ExploreFilterValues) => {
  const limit = Number(maxBillRate);

  return limit > 0 ? limit : undefined;
};

// A date input gives an empty string until a whole date is typed
export const getAvailableBy = ({ availableBy }: ExploreFilterValues) =>
  /^\d{4}-\d{2}-\d{2}$/.test(availableBy) ? availableBy : undefined;

export const getMinYears = ({ minYears }: ExploreFilterValues) => {
  const years = Number(minYears);

  return years > 0 ? years : undefined;
};

export const hasFilters = (filters: ExploreFilterValues) =>
  getMaxBillRate(filters) !== undefined ||
  getAvailableBy(filters) !== undefined ||
  getMinYears(filters) !== undefined ||
  filters.openToRelocation;

// Every filter that is set must pass. For the rate, a profile is within budget when the
// lowest rate it asks for fits under the limit, so $80-$120 stays for a limit of $90.
export const filterExploreProfiles = (
  profiles: ExploreProfile[],
  filters: ExploreFilterValues,
) => {
  if (!hasFilters(filters)) return profiles;

  const maxBillRate = getMaxBillRate(filters);
  const availableBy = getAvailableBy(filters);
  const minYears = getMinYears(filters);

  return profiles.filter(
    ({
      billRateMin,
      yearsOfExperience,
      candidate: { availableFrom, openToRelocation },
    }) => {
      const fitsRate =
        maxBillRate === undefined ||
        (billRateMin !== undefined && billRateMin <= maxBillRate);
      const fitsDate =
        availableBy === undefined ||
        (availableFrom !== undefined && availableFrom <= availableBy);
      const fitsYears = minYears === undefined || yearsOfExperience >= minYears;
      // not answered counts as no
      const fitsRelocation = !filters.openToRelocation || openToRelocation === true;

      return fitsRate && fitsDate && fitsYears && fitsRelocation;
    },
  );
};
