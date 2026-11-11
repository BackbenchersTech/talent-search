import { RESERVED_SUBDOMAINS } from './config';

export const SLUG_MIN_LENGTH = 3;
export const SLUG_MAX_LENGTH = 63; // DNS label limit

// lowercase letters, digits and hyphens; can't start or end with a hyphen
const SLUG_FORMAT = /^[a-z0-9]([a-z0-9-]*[a-z0-9])?$/;

export const isReservedSlug = (slug: string) => RESERVED_SUBDOMAINS.has(slug);

/** Returns an error message for an unusable tenant slug, or `null` when it is fine. */
export const getSlugError = (slug: string): string | null => {
  if (slug.length < SLUG_MIN_LENGTH || slug.length > SLUG_MAX_LENGTH) {
    return `Use ${SLUG_MIN_LENGTH}-${SLUG_MAX_LENGTH} characters.`;
  }

  if (!SLUG_FORMAT.test(slug)) {
    return 'Use only lowercase letters, numbers and hyphens, and start and end with a letter or number.';
  }

  // "--" is reserved for internationalized domain names (xn--...)
  if (slug.includes('--')) {
    return 'Avoid consecutive hyphens.';
  }

  if (isReservedSlug(slug)) {
    return 'This name is reserved. Please choose another.';
  }

  return null;
};

/** Best-effort conversion of a free-form name into a slug candidate. */
export const slugify = (value: string) =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, SLUG_MAX_LENGTH)
    .replace(/-+$/g, '');
