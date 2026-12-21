import { getSearchTerms, isRefCode } from '@/lib/data/candidates/candidateSearch';
import { ExploreProfile } from '@/lib/data/profiles/profileTypes';
import MiniSearch from 'minisearch';

const JOB_TITLES_FIELD = 'jobTitles';

const TEXT_FIELDS = ['title', 'skills', 'location', JOB_TITLES_FIELD];

const NO_HITS = { words: 0, titleWords: 0, cardWords: 0 };

const FILLER_WORDS = new Set([
  'a',
  'an',
  'and',
  'exp',
  'experience',
  'for',
  'in',
  'of',
  'or',
  'the',
  'with',
]);

const MIN_TYPO_LENGTH = 5;

const TYPO_TOLERANCE = 0.2;

// "7 years", "7+ yrs exp", "7 years of experience". A range such as "5-7 years" asks for the lower number.
const YEARS_PATTERN =
  /(?<![\p{L}\p{N}.])(\d{1,2})\s*(?:(?:-|–|to)\s*\d{1,2}\s*)?\+?\s*(?:years?|yrs?|yoe)(?![\p{L}\p{N}])(?:\s+(?:of\s+)?exp(?:erience)?(?![\p{L}\p{N}]))?/giu;

type ExploreQuery = {
  words: string[];
  // the last word, while it may still be being typed
  partialWord?: string;
  minYears?: number;
};

// not split on every symbol, so C++, C#, .NET and Node.js stay whole
const splitWords = (text: string) =>
  text.toLowerCase().match(/\.?[\p{L}\p{N}]+(?:\.[\p{L}\p{N}]+)*(?:\+\+|#)?/gu) ?? [];

const dropJsSuffix = (word: string) => word.replace(/(?<=.)\.js$/, '');

// Indexing only, so "react" finds "React.js" and ".net" finds "ASP.NET" without a
// search for "asp.net" also bringing up everything .NET
const addShortForms = (word: string) => {
  if (word.endsWith('.js')) return [word, dropJsSuffix(word)];
  if (/.\.net$/.test(word)) return [word, '.net'];

  return [word];
};

const toSingular = (word: string) =>
  word.length > 3 && word.endsWith('s') && !word.endsWith('ss')
    ? word.slice(0, -1)
    : word;

const parseExploreQuery = (text: string): ExploreQuery => {
  const [askedYears] = text.matchAll(YEARS_PATTERN);
  // taken out first, so the word before "7 years" counts as finished
  const rest = text.replace(YEARS_PATTERN, ' ');
  const words = splitWords(getSearchTerms(rest).join(' ')).map(dropJsSuffix);
  const partialWord = /[\s,]$/.test(rest) ? undefined : words.at(-1);

  return {
    words: [...new Set(words)].filter(
      (word) => word === partialWord || !FILLER_WORDS.has(word),
    ),
    partialWord,
    minYears: askedYears && Number(askedYears[1]),
  };
};

// Expects the profiles newest first. Returns a function from the typed text to the
// matching profiles: most words matched, then most of them in the title, then newest.
// Enough years for what was asked counts as one more word, behind a real one on a tie.
// A word on the card outranks one found only in a past job's title.
export const createExploreSearch = (profiles: ExploreProfile[]) => {
  const index = new MiniSearch({
    fields: [...TEXT_FIELDS, 'refCode'],
    tokenize: (text) => splitWords(text).flatMap(addShortForms),
    searchOptions: { tokenize: splitWords },
    processTerm: toSingular,
  });
  index.addAll(
    profiles.map(({ id, title, jobTitles, skills, refCode, candidate }) => ({
      id,
      title,
      refCode,
      skills: skills.join(', '),
      location: [candidate.city, candidate.state, candidate.country].join(' '),
      [JOB_TITLES_FIELD]: jobTitles.join('\n'),
    })),
  );

  const findWord = (word: string, prefix: boolean) => {
    const isCode = isRefCode(word);
    const fields = isCode ? [...TEXT_FIELDS, 'refCode'] : TEXT_FIELDS;
    const results = index.search(word, { fields, prefix });

    // Typos are only guessed for longer words that nothing has as spelled, so "scala"
    // doesn't also bring up "scale".
    if (results.length || isCode || word.length < MIN_TYPO_LENGTH) return results;

    return index.search(word, { fields, fuzzy: TYPO_TOLERANCE });
  };

  const rank = ({ words, partialWord, minYears }: ExploreQuery) => {
    const hits = new Map<string, typeof NO_HITS>();

    words.forEach((word) => {
      findWord(word, word === partialWord).forEach(({ id, match }) => {
        const hit = hits.get(id) ?? NO_HITS;
        const foundIn = Object.values(match).flat();
        const onCard = foundIn.some((field) => field !== JOB_TITLES_FIELD);

        hits.set(id, {
          words: hit.words + 1,
          titleWords: hit.titleWords + (foundIn.includes('title') ? 1 : 0),
          cardWords: hit.cardWords + (onCard ? 1 : 0),
        });
      });
    });

    return profiles
      .flatMap((profile) => {
        const hit = hits.get(profile.id) ?? NO_HITS;
        const hasYears = minYears !== undefined && profile.yearsOfExperience >= minYears;
        const terms = hit.words + (hasYears ? 1 : 0);

        return terms ? [{ profile, terms, ...hit }] : [];
      })
      .toSorted(
        (a, b) =>
          b.terms - a.terms ||
          b.words - a.words ||
          b.titleWords - a.titleWords ||
          b.cardWords - a.cardWords,
      )
      .map(({ profile }) => profile);
  };

  return (text: string) => {
    const query = parseExploreQuery(text);

    const isBlank = !query.words.length && query.minYears === undefined;

    return isBlank ? profiles : rank(query);
  };
};
