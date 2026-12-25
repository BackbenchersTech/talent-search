import { createCandidateId } from '@/lib/data/candidates/candidateTransforms';
import { createProfileId } from '@/lib/data/profiles/profileTransforms';
import type { RecipientDecision } from '@/lib/data/sharePages/sharePageTypes';
import { encodeUUID } from '@/lib/utils/base62';
import { createUrlIdDecoder } from '@/lib/utils/createUrlIdDecoder';
import {
  InboxRequest,
  PreviousReview,
  RequestDetails,
  RequestKind,
  RequestProfile,
  RequestType,
  type ReviewOutcome,
} from './requestTypes';

export const REQUEST_ID_PREFIX = 'rqst_';

export const createRequestId = (id: string) => `${REQUEST_ID_PREFIX}${encodeUUID(id)}`;

export const decodeRequestId = createUrlIdDecoder(REQUEST_ID_PREFIX);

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
  id,
  name,
  email,
  type,
  reviewOutcome,
  sharePageTitle,
  createdAt,
}: {
  id: string;
  name: string;
  email: string;
  type: RequestType;
  reviewOutcome: ReviewOutcome | null;
  sharePageTitle: string | null;
  createdAt: Date;
}): InboxRequest => ({
  id: createRequestId(id),
  name,
  email,
  kind: getRequestKind(type, reviewOutcome),
  sharePageTitle: sharePageTitle ?? undefined,
  receivedAt: createdAt,
});

const mapRequestProfileRow = ({
  id,
  title,
  decision,
  profileId,
  candidateId,
  firstName,
  lastName,
}: {
  id: string;
  title: string;
  decision: RecipientDecision | null;
  profileId: string | null;
  candidateId: string | null;
  firstName: string | null;
  lastName: string | null;
}): RequestProfile => ({
  id,
  title,
  decision: decision ?? undefined,
  profile:
    profileId && candidateId
      ? {
          id: createProfileId(profileId),
          candidateId: createCandidateId(candidateId),
          candidateName: `${firstName} ${lastName}`,
        }
      : undefined,
});

type RequestProfileRow = Parameters<typeof mapRequestProfileRow>[0] & {
  requestId: string;
};

const mapRequestProfiles = (requestId: string, rows: RequestProfileRow[]) =>
  rows.filter((row) => row.requestId === requestId).map(mapRequestProfileRow);

const mapPreviousReviewRow = (
  {
    id,
    reviewOutcome,
    note,
    createdAt,
  }: {
    id: string;
    reviewOutcome: ReviewOutcome | null;
    note: string | null;
    createdAt: Date;
  },
  profileRows: RequestProfileRow[],
): PreviousReview => ({
  id: createRequestId(id),
  kind: getRequestKind(RequestType.REVIEW, reviewOutcome),
  receivedAt: createdAt,
  note: note ?? undefined,
  profiles: mapRequestProfiles(id, profileRows),
});

export const mapRequestDetailsRow = (
  {
    company,
    note,
    ...row
  }: Parameters<typeof mapInboxRequestRow>[0] & {
    company: string | null;
    note: string | null;
  },
  profileRows: RequestProfileRow[],
  previousReviewRows: Parameters<typeof mapPreviousReviewRow>[0][],
): RequestDetails => ({
  ...mapInboxRequestRow(row),
  profiles: mapRequestProfiles(row.id, profileRows),
  previousReviews: previousReviewRows.map((review) =>
    mapPreviousReviewRow(review, profileRows),
  ),
  company: company ?? undefined,
  note: note ?? undefined,
});
