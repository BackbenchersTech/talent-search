import { SharePages } from '@/lib/db/schema';
import { encodeUUID } from '@/lib/utils/base62';
import { createUrlIdDecoder } from '@/lib/utils/createUrlIdDecoder';
import { InferSelectModel } from 'drizzle-orm';
import { PASSCODE_LENGTH, SharePage } from './shareTypes';

export const SHARE_PAGE_ID_PREFIX = 'share_';
export const createSharePageId = (id: string) =>
  `${SHARE_PAGE_ID_PREFIX}${encodeUUID(id)}`;
export const decodeSharePageId = createUrlIdDecoder(SHARE_PAGE_ID_PREFIX);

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
  passcode: row.passcode ?? undefined,
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
});
