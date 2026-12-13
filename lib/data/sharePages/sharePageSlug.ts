import { slugify } from '@/lib/tenancy/slug';
import { SHARE_SLUG_MAX_LENGTH, SHARE_SLUG_MIN_LENGTH } from './sharePageTypes';

const SHARE_SLUG_FORMAT = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/** Returns an error message for an unusable share page address, or `null` when it is fine. */
export const getShareSlugError = (slug: string): string | null => {
  if (slug.length < SHARE_SLUG_MIN_LENGTH || slug.length > SHARE_SLUG_MAX_LENGTH) {
    return `Use ${SHARE_SLUG_MIN_LENGTH}-${SHARE_SLUG_MAX_LENGTH} characters.`;
  }

  if (!SHARE_SLUG_FORMAT.test(slug)) {
    return 'Use only lowercase letters, numbers and single hyphens, and start and end with a letter or number.';
  }

  return null;
};

export const slugifyShareTitle = (title: string) =>
  slugify(title).slice(0, SHARE_SLUG_MAX_LENGTH).replace(/-+$/g, '');
