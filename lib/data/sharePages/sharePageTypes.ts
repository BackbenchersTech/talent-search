import type { ReviewOutcome } from '@/lib/data/requests/requestTypes';
import type { Profile, ProfileCardData } from '@/lib/data/profiles/profileTypes';

export const MAX_SHARE_PAGE_PROFILES = 50;

export const SHARE_TITLE_MAX_LENGTH = 60;

export const SHARE_SLUG_MIN_LENGTH = 3;
export const SHARE_SLUG_MAX_LENGTH = 60;

export const PASSCODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const PASSCODE_LENGTH = 8;
// room for the spaces and hyphen a pasted passcode may have
export const PASSCODE_INPUT_MAX_LENGTH = PASSCODE_LENGTH + 4;

export const ShareAccess = {
  OPEN: 'open',
  PRIVATE: 'private',
} as const;
export type ShareAccess = (typeof ShareAccess)[keyof typeof ShareAccess];

export const SHARE_ACCESS_LABELS: Record<ShareAccess, string> = {
  open: 'Open',
  private: 'Private',
};

export const SharePageStatus = {
  DRAFT: 'draft',
  PUBLISHED: 'published',
} as const;
export type SharePageStatus = (typeof SharePageStatus)[keyof typeof SharePageStatus];

export const SHARE_PAGE_STATUS_LABELS: Record<SharePageStatus, string> = {
  draft: 'Draft',
  published: 'Live',
};

export type SharePage = {
  id: string;
  title: string;
  slug: string;
  showCandidateNames: boolean;
  access: ShareAccess;
  status: SharePageStatus;
  passcode?: string;
  createdAt: Date;
  updatedAt: Date;
};

export type SharePageListItem = Omit<SharePage, 'passcode' | 'createdAt'> & {
  profileCount: number;
  creatorLabel?: string;
};

export type SharePageSettings = Pick<
  SharePage,
  'id' | 'title' | 'slug' | 'showCandidateNames' | 'access'
>;

export type ProfileSharePage = SharePageSettings &
  Pick<SharePage, 'status'> & { hasProfile: boolean };

export type CreatedSharePage = {
  id: string;
  slug: string;
  passcode?: string;
};

export type SharePageProfile = {
  id: string;
  candidateId: string;
  title: string;
  refCode: string;
  candidateName: string;
};

export type RecipientReview = {
  outcome: ReviewOutcome;
  note?: string;
  sentAt: Date;
};

export type SharePageRecipient = {
  id: string;
  name: string;
  email: string;
  token: string;
  lastOpenedAt?: Date;
  review?: RecipientReview;
};

export type RecipientSuggestion = Pick<SharePageRecipient, 'name' | 'email'>;

export const SELECT_PROFILES_PAGE_SIZE = 20;
export const SELECT_PROFILES_SEARCH_MAX_LENGTH = 100;

export type SelectableSharePageProfile = SharePageProfile & { onPage: boolean };

export type SelectableSharePageProfilesPage = {
  profiles: SelectableSharePageProfile[];
  hasMore: boolean;
};

export const RecipientDecision = {
  SHORTLIST: 'shortlist',
  PASS: 'pass',
} as const;
export type RecipientDecision =
  (typeof RecipientDecision)[keyof typeof RecipientDecision];

export type PublicSharePage = Pick<SharePage, 'title' | 'access'>;

export type RecipientDecisions = Partial<Record<string, RecipientDecision>>;

export type SharePageProfileDecision = {
  recipientId: string;
  recipientName: string;
  decision: RecipientDecision;
};

// keyed by profile id
export type SharePageDecisionsByProfile = Partial<
  Record<string, SharePageProfileDecision[]>
>;

// A choice a recipient has made, sent or not. What they chose stays private until sent.
export type SharePageDraft = { recipientId: string; profileId: string };

export type PublicSharePageRecipient = Pick<SharePageRecipient, 'name'> & {
  decisions: RecipientDecisions;
  // only set once they have sent a review
  sentDecisions?: RecipientDecisions;
};

// candidateName is only there when the page shows names
export type SharePageProfileWithCandidate = ProfileCardData &
  Pick<Profile, 'refCode'> & {
    candidateName?: string;
  };

export type SharePageView =
  | { kind: 'unavailable' }
  | { kind: 'gate' }
  | {
      kind: 'page';
      page: PublicSharePage;
      profiles: SharePageProfileWithCandidate[];
      isDraft: boolean;
      recipient?: PublicSharePageRecipient;
    };
