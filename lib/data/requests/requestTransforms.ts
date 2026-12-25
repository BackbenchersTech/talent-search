import { encodeUUID } from '@/lib/utils/base62';
import { createUrlIdDecoder } from '@/lib/utils/createUrlIdDecoder';
import {
  InboxRequest,
  RequestDetails,
  RequestKind,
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

export const mapRequestDetailsRow = ({
  company,
  note,
  ...row
}: Parameters<typeof mapInboxRequestRow>[0] & {
  company: string | null;
  note: string | null;
}): RequestDetails => ({
  ...mapInboxRequestRow(row),
  company: company ?? undefined,
  note: note ?? undefined,
});
