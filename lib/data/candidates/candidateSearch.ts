import { REF_CODE_LENGTH } from '@/lib/data/profiles/profileTypes';

const REF_CODE_PATTERN = new RegExp(`^[0-9a-f]{${REF_CODE_LENGTH}}$`, 'i');

export const isRefCode = (term: string) => REF_CODE_PATTERN.test(term);

// codes are shown as "Ref: 7F2A9C", so a pasted label isn't treated as a word to match
export const getSearchTerms = (search = '') =>
  search
    .replace(/\bref:/gi, ' ')
    .split(/\s+/)
    .filter(Boolean);

const includesTerm = (value: string, term: string) =>
  value.toLowerCase().includes(term.toLowerCase());

// the table shows only the first title, so the one that explains a match has to lead
export const sortProfilesBySearchMatch = <T extends { title: string; refCode: string }>(
  profiles: T[],
  { firstName, lastName }: { firstName: string; lastName: string },
  searchTerms: string[],
) => {
  // words the name doesn't cover have to be explained by a title or ref code
  const titleTerms = searchTerms.filter(
    (term) => !includesTerm(firstName, term) && !includesTerm(lastName, term),
  );
  const countHits = ({ title, refCode }: T) =>
    titleTerms.filter(
      (term) => includesTerm(title, term) || term.toUpperCase() === refCode,
    ).length;

  return profiles.toSorted((a, b) => countHits(b) - countHits(a));
};
