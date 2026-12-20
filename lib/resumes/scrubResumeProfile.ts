import { CandidateLocation, ResumeName } from '@/lib/data/candidates/candidateTypes';
import { EducationInput, EducationSchema } from '@/lib/data/education/educationRules';
import {
  ExperienceInput,
  ExperienceSchema,
  MAX_EXPERIENCE_DESCRIPTION_LENGTH,
  reconcileEndDate,
  validateExperienceDates,
} from '@/lib/data/experiences/experienceRules';
import { MAX_BIO_LENGTH, MAX_TITLE_LENGTH } from '@/lib/data/profiles/profileTypes';
import { z } from 'zod';

export const MAX_RESUME_SKILLS = 30;
export const MAX_RESUME_EXPERIENCES = 20;

export const MAX_SKILL_LENGTH = 60;
export const MAX_PLACE_LENGTH = 60;
export const MAX_NAME_LENGTH = 60;
const EARLIEST_EXPERIENCE_YEAR = 1950;

export interface RawResumeExperience {
  title: string;
  company: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
  description: string;
}

export interface RawResumeEducation {
  degree: EducationInput['degree'] | 'OTHER';
  school: string;
  fieldOfStudy: string;
}

export interface RawResumeLocation {
  city: string;
  state: string;
  country: string;
}

export interface RawResumeName {
  firstName: string;
  lastName: string;
  nickname: string;
}

export interface RawResumeProfile {
  name: RawResumeName;
  email: string;
  title: string;
  summary: string;
  skills: string[];
  experiences: RawResumeExperience[];
  education: RawResumeEducation[];
  location: RawResumeLocation;
}

export interface ScrubbedResumeProfile {
  name?: ResumeName;
  email?: string;
  title: string;
  summary: string;
  skills: string[];
  experiences: ExperienceInput[];
  education: EducationInput[];
  location: CandidateLocation;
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
const RESUME_DATE_PATTERN = /^(\d{4})(?:-(\d{2}))?(?:-\d{2})?$/;
const BULLET_PREFIX = /^[-*•·–]\s*/;
// letters and the punctuation in place names, so a street address or postal code fails
const PLACE_PATTERN = /^[\p{L}\p{M} .'’()-]+$/u;
const NAME_PATTERN = /^[\p{L}\p{M} .'’-]+$/u;

const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const dropCredentials = (name: string) => name.split(',')[0];

const buildNamePattern = (names: string[]) => {
  const words = names
    .flatMap((name) => name.split(/[\s()"“”]+/))
    .filter((word) => word.length > 1);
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

// The summary and the role descriptions show on public pages, where a name or contact detail
// must never appear. A sentence or line that holds one is dropped whole, because cutting the
// name out of "Jane is a backend engineer." leaves a broken sentence, and a pronoun can't be
// picked from a name.
const createIdentifies = (subject: ResumeSubject, resumeName: RawResumeName) => {
  const { firstName, lastName, nickname } = resumeName;
  const namePattern = buildNamePattern([
    subject.firstName,
    subject.lastName,
    ...[firstName, lastName, nickname].map(dropCredentials),
  ]);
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

// A month and year becomes the first of that month, as the experience form saves it, and a
// year alone becomes January 1.
const parseResumeDate = (value: string) => {
  const match = RESUME_DATE_PATTERN.exec(value.trim());
  if (!match) return undefined;

  const year = Number(match[1]);
  const month = Number(match[2] ?? '1');
  const isPlausible =
    year >= EARLIEST_EXPERIENCE_YEAR &&
    year <= new Date().getFullYear() &&
    month >= 1 &&
    month <= 12;
  if (!isPlausible) return undefined;

  return `${match[1]}-${String(month).padStart(2, '0')}-01`;
};

const scrubDescription = (description: string, identifies: (text: string) => boolean) => {
  const lines = description
    .split(/\r?\n/)
    .map((line) => collapseWhitespace(line.replace(BULLET_PREFIX, '')))
    .filter((line) => line && !identifies(line));

  let result = '';
  for (const line of lines) {
    const next = result ? `${result}\n${line}` : line;
    if (next.length > MAX_EXPERIENCE_DESCRIPTION_LENGTH) break;
    result = next;
  }

  return result;
};

const scrubExperiences = (
  experiences: RawResumeExperience[],
  identifies: (text: string) => boolean,
) => {
  const result: ExperienceInput[] = [];

  for (const raw of experiences) {
    const startDate = parseResumeDate(raw.startDate);
    if (!startDate) continue;

    const title = collapseWhitespace(raw.title);
    const company = collapseWhitespace(raw.company);
    if (identifies(title) || identifies(company)) continue;

    const parsed = ExperienceSchema.safeParse({
      title,
      company,
      startDate,
      endDate: parseResumeDate(raw.endDate),
      isCurrent: raw.isCurrent,
      description: scrubDescription(raw.description, identifies) || undefined,
    });
    if (!parsed.success) continue;

    const experience = reconcileEndDate(parsed.data);
    if (Object.keys(validateExperienceDates(experience)).length) continue;

    result.push(experience);
    if (result.length === MAX_RESUME_EXPERIENCES) break;
  }

  return result;
};

const scrubEducation = (
  education: RawResumeEducation[],
  identifies: (text: string) => boolean,
) => {
  const result: EducationInput[] = [];

  for (const raw of education) {
    const school = collapseWhitespace(raw.school);
    const fieldOfStudy = collapseWhitespace(raw.fieldOfStudy);
    if (identifies(school) || identifies(fieldOfStudy)) continue;

    // 'OTHER' fails the degree check, as do a blank school and a blank field of study
    const parsed = EducationSchema.safeParse({
      school,
      degree: raw.degree,
      fieldOfStudy,
    });
    if (parsed.success) result.push(parsed.data);
  }

  return result;
};

const keepIfMatches = (value: string, pattern: RegExp, maxLength: number) => {
  const cleaned = collapseWhitespace(value);
  if (cleaned.length > maxLength || !pattern.test(cleaned)) return undefined;

  return cleaned;
};

const scrubPlace = (value: string) =>
  keepIfMatches(value, PLACE_PATTERN, MAX_PLACE_LENGTH);

const scrubNamePart = (value: string) =>
  keepIfMatches(dropCredentials(value), NAME_PATTERN, MAX_NAME_LENGTH);

const scrubName = ({ firstName, lastName, nickname }: RawResumeName) => {
  const first = scrubNamePart(firstName);
  const last = scrubNamePart(lastName);
  if (!first || !last) return undefined;

  return { firstName: first, lastName: last, nickname: scrubNamePart(nickname) };
};

const scrubEmail = (email: string) => {
  const parsed = z.email().safeParse(email.trim());

  return parsed.success ? parsed.data : undefined;
};

// Not checked against the person's name, because Austin, Jordan and Charlotte are both.
const scrubLocation = ({ city, state, country }: RawResumeLocation) => ({
  city: scrubPlace(city),
  state: scrubPlace(state),
  country: scrubPlace(country),
});

/**
 * Applies the limits the profile forms use and removes the person's name and any email
 * address or phone number. A field that can't be kept comes back empty: the title as '', the
 * summary as '' and skills as []. A role that can't be kept is left out of the experiences.
 */
export const scrubResumeProfile = (
  raw: RawResumeProfile,
  subject: ResumeSubject,
): ScrubbedResumeProfile => {
  const identifies = createIdentifies(subject, raw.name);

  return {
    name: scrubName(raw.name),
    email: scrubEmail(raw.email),
    title: scrubTitle(raw.title, identifies),
    summary: scrubSummary(raw.summary, identifies),
    skills: scrubSkills(raw.skills, identifies),
    experiences: scrubExperiences(raw.experiences, identifies),
    education: scrubEducation(raw.education, identifies),
    location: scrubLocation(raw.location),
  };
};
