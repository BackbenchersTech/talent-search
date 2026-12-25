import { InboxRequest, RequestKind, type ReviewOutcome } from './requestTypes';

// only a review has an outcome; otherwise a request without profiles is "Contact us"
const getRequestKind = (
  reviewOutcome: ReviewOutcome | null,
  profileCount: number,
): RequestKind => {
  if (reviewOutcome) return reviewOutcome;

  return profileCount > 0 ? RequestKind.INTERVIEW : RequestKind.CONTACT;
};

export const mapInboxRequestRow = ({
  name,
  email,
  reviewOutcome,
  profileCount,
  sharePageTitle,
  createdAt,
}: {
  name: string;
  email: string;
  reviewOutcome: ReviewOutcome | null;
  profileCount: number;
  sharePageTitle: string | null;
  createdAt: Date;
}): InboxRequest => ({
  name,
  email,
  kind: getRequestKind(reviewOutcome, profileCount),
  sharePageTitle: sharePageTitle ?? undefined,
  receivedAt: createdAt,
});
