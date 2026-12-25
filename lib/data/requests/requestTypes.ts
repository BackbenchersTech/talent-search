export const MAX_REQUEST_PROFILES = 3;

export const REQUEST_MAX_LENGTHS = {
  name: 100,
  email: 254,
  company: 100,
  note: 1000,
} as const;

export const ReviewOutcome = {
  SHORTLIST: 'shortlist',
  SHORTLIST_AND_MORE: 'shortlist_and_more',
  MORE_CANDIDATES: 'more_candidates',
} as const;
export type ReviewOutcome = (typeof ReviewOutcome)[keyof typeof ReviewOutcome];
