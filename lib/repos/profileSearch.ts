import { isRefCode } from '@/lib/data/candidates/candidateSearch';
import { Candidates, Profiles } from '@/lib/db/schema';
import { and, ilike, or, sql } from 'drizzle-orm';

export const toContainsPattern = (term: string) => `%${term.replace(/[\\%_]/g, '\\$&')}%`;

// a ref code is the end of the profile id; only a whole code is matched against it
const matchesRefCode = (term: string) =>
  isRefCode(term) ? ilike(sql`${Profiles.id}::text`, `%${term}`) : undefined;

export const matchesName = (pattern: string) =>
  or(ilike(Candidates.firstName, pattern), ilike(Candidates.lastName, pattern));

// every term must match the candidate's name, the profile's title or its ref code
export const matchesProfileTerms = (searchTerms: string[]) =>
  and(
    ...searchTerms.map((term) =>
      or(
        matchesName(toContainsPattern(term)),
        ilike(Profiles.title, toContainsPattern(term)),
        matchesRefCode(term),
      ),
    ),
  );
