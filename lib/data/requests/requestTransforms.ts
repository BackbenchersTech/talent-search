import { createCandidateId } from '@/lib/data/candidates/candidateTransforms';
import { createProfileId } from '@/lib/data/profiles/profileTransforms';
import type { RecipientDecision } from '@/lib/data/sharePages/sharePageTypes';
import { encodeUUID } from '@/lib/utils/base62';
import { createUrlIdDecoder } from '@/lib/utils/createUrlIdDecoder';
import {
  InboxRequest,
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

export const mapRequestDetailsRow = (
  {
    company,
    note,
    ...row
  }: Parameters<typeof mapInboxRequestRow>[0] & {
    company: string | null;
    note: string | null;
  },
  profileRows: Parameters<typeof mapRequestProfileRow>[0][],
): RequestDetails => ({
  ...mapInboxRequestRow(row),
  profiles: profileRows.map(mapRequestProfileRow),
  company: company ?? undefined,
  note: note ?? undefined,
});
