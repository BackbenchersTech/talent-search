import { MAX_BIO_LENGTH, MAX_TITLE_LENGTH } from '@/lib/data/profiles/profileTypes';

export const MAX_RESUME_SKILLS = 30;

const MAX_SKILL_LENGTH = 60;

export interface RawResumeProfile {
  title: string;
  summary: string;
  skills: string[];
}

export interface ResumeSubject {
  firstName: string;
  lastName: string;
  email?: string | null;
  phone?: string | null;
}

const EMAIL_PATTERN = /[^\s@]+@[^\s@]+\.[^\s@]+/;
// 10 digits or more, so a year range like "2018 - 2023" doesn't count as a phone number
const PHONE_PATTERN = /\+?\d(?:[\s().-]*\d){9,}/;
const SENTENCE_BREAK = /(?<=[.!?])\s+/;

const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const buildNamePattern = ({ firstName, lastName }: ResumeSubject) => {
  const words = [...firstName.split(/\s+/), ...lastName.split(/\s+/)].filter(
    (word) => word.length > 1,
  );
  if (words.length === 0) return null;

  return new RegExp(
    `(?<![\\p{L}\\p{N}])(?:${words.map(escapeRegExp).join('|')})(?![\\p{L}\\p{N}])`,
    'iu',
  );
};

const buildOwnPhonePattern = (phone?: string | null) => {
  const digits = phone?.replace(/\D/g, '') ?? '';
  if (digits.length < 7) return null;

  return new RegExp(digits.split('').join('[\\s().-]*'));
};

// The summary shows on public pages, where a name or contact detail must never appear. A
// sentence that holds one is dropped whole, because cutting the name out of "Jane is a backend
// engineer." leaves a broken sentence, and a pronoun can't be picked from a name.
const createIdentifies = (subject: ResumeSubject) => {
  const namePattern = buildNamePattern(subject);
  const ownPhonePattern = buildOwnPhonePattern(subject.phone);

  return (text: string) =>
    EMAIL_PATTERN.test(text) ||
    PHONE_PATTERN.test(text) ||
    Boolean(namePattern?.test(text)) ||
    Boolean(ownPhonePattern?.test(text));
};

const collapseWhitespace = (text: string) => text.replace(/\s+/g, ' ').trim();

const scrubTitle = (title: string, identifies: (text: string) => boolean) => {
  const cleaned = collapseWhitespace(title);

  if (cleaned.length > MAX_TITLE_LENGTH || identifies(cleaned)) return '';

  return cleaned;
};

const scrubSummary = (summary: string, identifies: (text: string) => boolean) => {
  const sentences = collapseWhitespace(summary)
    .split(SENTENCE_BREAK)
    .filter((sentence) => sentence && !identifies(sentence));

  let result = '';
  for (const sentence of sentences) {
    const next = result ? `${result} ${sentence}` : sentence;
    if (next.length > MAX_BIO_LENGTH) break;
    result = next;
  }

  return result;
};

const scrubSkills = (skills: string[], identifies: (text: string) => boolean) => {
  const seen = new Set<string>();
  const result: string[] = [];

  for (const skill of skills) {
    const cleaned = collapseWhitespace(skill);
    const key = cleaned.toLowerCase();

    if (!cleaned || cleaned.length > MAX_SKILL_LENGTH || seen.has(key)) continue;
    if (identifies(cleaned)) continue;

    seen.add(key);
    result.push(cleaned);
  }

  return result.slice(0, MAX_RESUME_SKILLS);
};

/**
 * Applies the limits the profile forms use and removes the person's name and any email
 * address or phone number. A field that can't be kept comes back empty: the title as '', the
 * summary as '' and skills as [].
 */
export const scrubResumeProfile = (
  raw: RawResumeProfile,
  subject: ResumeSubject,
): RawResumeProfile => {
  const identifies = createIdentifies(subject);

  return {
    title: scrubTitle(raw.title, identifies),
    summary: scrubSummary(raw.summary, identifies),
    skills: scrubSkills(raw.skills, identifies),
  };
};
