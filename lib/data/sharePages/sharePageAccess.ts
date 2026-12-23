import { SharePages } from '@/lib/db/schema';
import { InferSelectModel } from 'drizzle-orm';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import 'server-only';

const MIN_SECRET_LENGTH = 32;
const COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

type PasscodePage = Pick<InferSelectModel<typeof SharePages>, 'id' | 'passcode'>;

const getSecret = () => {
  const secret = process.env.SHARE_ACCESS_SECRET;

  if (!secret || secret.length < MIN_SECRET_LENGTH) {
    throw new Error(
      `SHARE_ACCESS_SECRET must be set to at least ${MIN_SECRET_LENGTH} characters.`,
    );
  }

  return secret;
};

const cookieName = (pageId: string) => `share_access_${pageId}`;

const recipientCookieName = (pageId: string) => `share_recipient_${pageId}`;

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax',
  maxAge: COOKIE_MAX_AGE_SECONDS,
  path: '/',
} as const;

// Signed with the current passcode, so regenerating it (or switching the page to open
// and back, which issues a new one) makes every cookie from before stop working.
const accessToken = (page: PasscodePage) =>
  createHmac('sha256', getSecret()).update(`${page.id}:${page.passcode}`).digest('hex');

export const hasAccessCookie = async (page: PasscodePage) => {
  if (!page.passcode) return false;

  const value = (await cookies()).get(cookieName(page.id))?.value;
  if (!value) return false;

  const given = Buffer.from(value);
  const expected = Buffer.from(accessToken(page));

  return given.length === expected.length && timingSafeEqual(given, expected);
};

export const grantAccess = async (page: PasscodePage) => {
  (await cookies()).set(cookieName(page.id), accessToken(page), cookieOptions);
};

export const getRecipientToken = async (pageId: string) =>
  (await cookies()).get(recipientCookieName(pageId))?.value;

export const saveRecipientToken = async (pageId: string, token: string) => {
  (await cookies()).set(recipientCookieName(pageId), token, cookieOptions);
};
