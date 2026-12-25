import {
  InboxRequest,
  RequestKind,
  RequestType,
  type ReviewOutcome,
} from './requestTypes';

// a review is shown by its outcome, other requests by their stored type
const getRequestKind = (
  type: RequestType,
  reviewOutcome: ReviewOutcome | null,
): RequestKind => {
  if (reviewOutcome) return reviewOutcome;

  return type === RequestType.INTERVIEW_REQUEST
    ? RequestKind.INTERVIEW
    : RequestKind.CONTACT;
};

export const mapInboxRequestRow = ({
  name,
  email,
  type,
  reviewOutcome,
  sharePageTitle,
  createdAt,
}: {
  name: string;
  email: string;
  type: RequestType;
  reviewOutcome: ReviewOutcome | null;
  sharePageTitle: string | null;
  createdAt: Date;
}): InboxRequest => ({
  name,
  email,
  kind: getRequestKind(type, reviewOutcome),
  sharePageTitle: sharePageTitle ?? undefined,
  receivedAt: createdAt,
});
