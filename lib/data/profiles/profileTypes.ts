import { ExploreCandidate } from '../candidates/candidateTypes';

export const MAX_BIO_LENGTH = 1000;

export const MAX_TITLE_LENGTH = 200;

export const REF_CODE_LENGTH = 6;

export const ProfileStatus = {
  DRAFT: 'DRAFT',
  PUBLISHED: 'PUBLISHED',
  ARCHIVED: 'ARCHIVED',
} as const;
export type ProfileStatus = keyof typeof ProfileStatus;

export const PROFILE_STATUS_LABELS: Record<ProfileStatus, string> = {
  DRAFT: 'Draft',
  PUBLISHED: 'Published',
  ARCHIVED: 'Archived',
};

export type Profile = {
  id: string;
  candidateId: string;
  refCode: string;
  title: string;
  status: ProfileStatus;
  billRateMin?: number;
  billRateMax?: number;
  bio?: string;
  skills: string[];
  createdAt: Date;
  updatedAt: Date;
};

export type ProfileOption = Pick<Profile, 'id' | 'title' | 'status'>;

export type ProfileWithCandidate = Profile & {
  candidate: ExploreCandidate;
  yearsOfExperience: number;
};

export type ProfileCardData = Pick<
  ProfileWithCandidate,
  'id' | 'title' | 'skills' | 'billRateMin' | 'billRateMax' | 'yearsOfExperience'
> & {
  candidate: Pick<ExploreCandidate, 'city' | 'state' | 'country' | 'availableFrom'>;
};

export type ProfileDetailData = Pick<
  Profile,
  'id' | 'refCode' | 'title' | 'bio' | 'skills' | 'billRateMin' | 'billRateMax'
>;

// jobTitles are searched but not shown on the card, and openToRelocation is filtered on
// but not shown either
export type ExploreProfile = ProfileCardData &
  Pick<Profile, 'refCode'> & {
    jobTitles: string[];
    candidate: Pick<ExploreCandidate, 'openToRelocation'>;
  };

// candidateName is only there on a share page that shows names
export type ShortlistProfile = Pick<Profile, 'id' | 'title' | 'refCode'> & {
  candidateName?: string;
};
