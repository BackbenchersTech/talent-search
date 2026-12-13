export const MAX_SHARE_PAGE_PROFILES = 50;

export const SHARE_TITLE_MAX_LENGTH = 60;

export const SHARE_SLUG_MIN_LENGTH = 3;
export const SHARE_SLUG_MAX_LENGTH = 60;

export const PASSCODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const PASSCODE_LENGTH = 8;

export const ShareAccess = {
  OPEN: 'open',
  PASSCODE: 'passcode',
} as const;
export type ShareAccess = (typeof ShareAccess)[keyof typeof ShareAccess];

export const SHARE_ACCESS_LABELS: Record<ShareAccess, string> = {
  open: 'Open',
  passcode: 'Passcode',
};

export type SharePage = {
  id: string;
  title: string;
  slug: string;
  showCandidateNames: boolean;
  access: ShareAccess;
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

export type SharePageProfile = {
  id: string;
  candidateId: string;
  title: string;
  refCode: string;
  candidateName: string;
};

export const SELECT_PROFILES_PAGE_SIZE = 20;
export const SELECT_PROFILES_SEARCH_MAX_LENGTH = 100;

export type SelectableSharePageProfile = SharePageProfile & { onPage: boolean };

export type SelectableSharePageProfilesPage = {
  profiles: SelectableSharePageProfile[];
  hasMore: boolean;
};
