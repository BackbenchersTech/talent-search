import type { EducationInput } from '@/lib/data/education/educationRules';
import type { Profile } from '@/lib/data/profiles/profileTypes';
import { SORT_ORDER, type SortOrder } from '@/lib/constants/sort';

export const CandidateStatus = {
  ACTIVE: 'ACTIVE',
  INACTIVE: 'INACTIVE',
} as const;
export type CandidateStatus = keyof typeof CandidateStatus;

export const CANDIDATE_STATUS_LABELS: Record<CandidateStatus, string> = {
  ACTIVE: 'Active',
  INACTIVE: 'Inactive',
};

export const CANDIDATES_SORT_COLUMN = {
  NAME: 'name',
  CREATED_AT: 'createdAt',
} as const;
export type CandidatesSortColumn =
  (typeof CANDIDATES_SORT_COLUMN)[keyof typeof CANDIDATES_SORT_COLUMN];

export type CandidatesSort = {
  column: CandidatesSortColumn;
  order: SortOrder;
};

export const CANDIDATES_DEFAULT_SORT: CandidatesSort = {
  column: CANDIDATES_SORT_COLUMN.NAME,
  order: SORT_ORDER.ASC,
};

export const WORK_AUTHORIZATION_LABELS = {
  US_CITIZEN: 'US citizen',
  US_GREEN_CARD: 'Green card',
  US_H1B: 'H-1B',
  US_OPT: 'OPT',
  US_STEM_OPT: 'STEM OPT',
  US_EAD: 'EAD',
  US_TN: 'TN',
  US_OTHER: 'Other',
} as const;
export type WorkAuthorization = keyof typeof WORK_AUTHORIZATION_LABELS;

export type Candidate = {
  id: string;
  firstName: string;
  lastName: string;
  profileImageUrl?: string;
  bio?: string;
  city?: string;
  state?: string;
  country?: string;
  availableFrom?: string;
  openToRelocation?: boolean;
  status: CandidateStatus;
  email: string;
  phone?: string;
  payRateMin?: number;
  payRateMax?: number;
  payPercentage?: number;
  payCurrency: string;
  workAuthorization?: WorkAuthorization;
  education?: string;
  createdAt: Date;
  updatedAt: Date;
};

export type CandidateInternalDetails = Pick<
  Candidate,
  'email' | 'phone' | 'workAuthorization' | 'payRateMin' | 'payRateMax' | 'payPercentage'
>;

export type SdrOption = {
  userId: string;
  label: string;
};

export type CandidateSdr = {
  userId: string | null;
  options: SdrOption[];
};

export type CandidateLocationAndAvailability = Pick<
  Candidate,
  'city' | 'state' | 'country' | 'availableFrom' | 'openToRelocation'
>;

export type CandidateLocation = Pick<Candidate, 'city' | 'state' | 'country'>;

export type CandidateName = Pick<Candidate, 'firstName' | 'lastName'>;

export type ResumeName = CandidateName & { nickname?: string };

export type EmailHolder = { email: string; name: string };

export type CandidateUpdate = { key: string } & (
  | { field: 'name'; from: CandidateName; to: CandidateName }
  | { field: 'email'; from: string; to: string }
  | { field: 'location'; from: CandidateLocation; to: CandidateLocation }
  | {
      field: 'education';
      /** Set when an existing entry would change, and left out for a new one. */
      id?: string;
      previousFieldOfStudy?: string;
      /** The candidate's entries, sent with a new one so a duplicate can be spotted. */
      existing?: {
        degree: EducationInput['degree'];
        school?: string;
        fieldOfStudy?: string;
      }[];
      to: EducationInput;
    }
);

export type ExploreCandidate = Pick<Candidate, 'id'> & CandidateLocationAndAvailability;

export type CandidateProfileSummary = Pick<Profile, 'id' | 'title' | 'refCode'>;

export type CandidateWithProfiles = Candidate & {
  profiles: CandidateProfileSummary[];
  sdrLabel?: string;
};
