import { createCandidateId } from '@/lib/data/candidates/candidateTransforms';
import { createProfileId, createRefCode } from '@/lib/data/profiles/profileTransforms';
import { SharePageRecipients, SharePages } from '@/lib/db/schema';
import { encodeUUID } from '@/lib/utils/base62';
import { createUrlIdDecoder } from '@/lib/utils/createUrlIdDecoder';
import { InferSelectModel } from 'drizzle-orm';
import {
  PASSCODE_LENGTH,
  ProfileSharePage,
  SharePage,
  SharePageListItem,
  SharePageProfile,
  SharePageRecipient,
} from './sharePageTypes';

export const SHARE_PAGE_ID_PREFIX = 'page_';
export const createSharePageId = (id: string) =>
  `${SHARE_PAGE_ID_PREFIX}${encodeUUID(id)}`;
export const decodeSharePageId = createUrlIdDecoder(SHARE_PAGE_ID_PREFIX);

export const RECIPIENT_ID_PREFIX = 'rcpt_';
export const createRecipientId = (id: string) =>
  `${RECIPIENT_ID_PREFIX}${encodeUUID(id)}`;
export const decodeRecipientId = createUrlIdDecoder(RECIPIENT_ID_PREFIX);

// passcodes are shown as "K7M2-9QX4" and stored without the hyphen
export const formatPasscode = (passcode: string) =>
  `${passcode.slice(0, PASSCODE_LENGTH / 2)}-${passcode.slice(PASSCODE_LENGTH / 2)}`;

export const normalizePasscode = (input: string) =>
  input.toUpperCase().replace(/[\s-]/g, '');

export const mapSharePageRowToSharePage = (
  row: InferSelectModel<typeof SharePages>,
): SharePage => ({
  id: createSharePageId(row.id),
  title: row.title,
  slug: row.slug,
  showCandidateNames: row.showCandidateNames,
  access: row.access,
  status: row.status,
  passcode: row.passcode ?? undefined,
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
});

export const mapProfileSharePageRow = ({
  page,
  hasProfile,
}: {
  page: InferSelectModel<typeof SharePages>;
  hasProfile: boolean;
}): ProfileSharePage => ({
  id: createSharePageId(page.id),
  title: page.title,
  slug: page.slug,
  showCandidateNames: page.showCandidateNames,
  access: page.access,
  status: page.status,
  hasProfile,
});

export const mapSharePageProfileRow = ({
  id,
  candidateId,
  title,
  firstName,
  lastName,
}: {
  id: string;
  candidateId: string;
  title: string;
  firstName: string;
  lastName: string;
}): SharePageProfile => ({
  id: createProfileId(id),
  candidateId: createCandidateId(candidateId),
  title,
  refCode: createRefCode(id),
  candidateName: `${firstName} ${lastName}`,
});

// The token is the recipient's credential; the editor gets it only to build Copy link.
export const mapSharePageRecipientRow = (
  row: InferSelectModel<typeof SharePageRecipients>,
): SharePageRecipient => ({
  id: createRecipientId(row.id),
  name: row.name,
  email: row.email,
  token: row.token,
  lastOpenedAt: row.lastOpenedAt ?? undefined,
});

export const mapSharePageListRow = ({
  page,
  profileCount,
  creatorName,
  creatorEmail,
}: {
  page: InferSelectModel<typeof SharePages>;
  profileCount: number;
  creatorName: string | null;
  creatorEmail: string | null;
}): SharePageListItem => ({
  id: createSharePageId(page.id),
  title: page.title,
  slug: page.slug,
  showCandidateNames: page.showCandidateNames,
  access: page.access,
  status: page.status,
  updatedAt: page.updatedAt,
  profileCount,
  creatorLabel: creatorName || creatorEmail || undefined,
});
