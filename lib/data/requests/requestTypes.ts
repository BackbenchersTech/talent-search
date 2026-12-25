import type { RecipientDecision } from '@/lib/data/sharePages/sharePageTypes';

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

export const RequestType = {
  INTERVIEW_REQUEST: 'interview_request',
  CONTACT_US: 'contact_us',
  REVIEW: 'review',
} as const;
export type RequestType = (typeof RequestType)[keyof typeof RequestType];

export const RequestKind = {
  ...ReviewOutcome,
  INTERVIEW: 'interview',
  CONTACT: 'contact',
} as const;
export type RequestKind = (typeof RequestKind)[keyof typeof RequestKind];

export const REQUEST_KIND_LABELS: Record<RequestKind, string> = {
  [RequestKind.INTERVIEW]: 'Interview request',
  [RequestKind.CONTACT]: 'Contact us',
  [RequestKind.SHORTLIST]: 'Shortlist',
  [RequestKind.SHORTLIST_AND_MORE]: 'Shortlist, wants more',
  [RequestKind.MORE_CANDIDATES]: 'More candidates',
};

export type InboxRequest = {
  id: string;
  name: string;
  email: string;
  kind: RequestKind;
  sharePageTitle?: string;
  receivedAt: Date;
};

export type InboxRow = InboxRequest & { isUnread: boolean };

export type RequestProfile = {
  id: string;
  title: string;
  decision?: RecipientDecision;
  // left out once the profile is deleted
  profile?: { id: string; candidateId: string; candidateName: string };
};

export type PreviousReview = {
  id: string;
  kind: RequestKind;
  receivedAt: Date;
  note?: string;
  profiles: RequestProfile[];
};

export type RequestDetails = InboxRequest & {
  previousReviews: PreviousReview[];
  profiles: RequestProfile[];
  company?: string;
  note?: string;
};

export const InboxView = {
  MINE: 'mine',
  ALL: 'all',
} as const;
export type InboxView = (typeof InboxView)[keyof typeof InboxView];

export type InboxPage = {
  rows: InboxRow[];
  total: number;
  page: number;
  totalPages: number;
};
