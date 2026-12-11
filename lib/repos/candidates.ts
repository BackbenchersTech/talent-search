import { db } from '@/lib/db/client';
import { CandidateSdrs, Candidates, Profiles } from '@/lib/db/schema';
import { and, asc, count, desc, eq, exists, ilike, or, sql } from 'drizzle-orm';
import type { PgColumn } from 'drizzle-orm/pg-core';
import { isRefCode } from '@/lib/data/candidates/candidateSearch';
import {
  CANDIDATES_DEFAULT_SORT,
  CANDIDATES_SORT_COLUMN,
  CandidateStatus,
  CandidatesSort,
  CandidatesSortColumn,
  WorkAuthorization,
} from '@/lib/data/candidates/candidateTypes';
import { SORT_ORDER } from '@/lib/constants/sort';

type GetPaginatedOptions = {
  limit: number;
  offset: number;
  sort?: CandidatesSort;
  status?: CandidateStatus;
  searchTerms?: string[];
};

// first-of-chain tie-breakers keep pagination stable
const SORT_COLUMNS: Record<CandidatesSortColumn, readonly PgColumn[]> = {
  [CANDIDATES_SORT_COLUMN.NAME]: [Candidates.firstName, Candidates.lastName],
  [CANDIDATES_SORT_COLUMN.CREATED_AT]: [Candidates.createdAt],
};

const toContainsPattern = (term: string) => `%${term.replace(/[\\%_]/g, '\\$&')}%`;

// a ref code is the end of the profile id; only a whole code is matched against it
const matchesRefCode = (term: string) =>
  isRefCode(term) ? ilike(sql`${Profiles.id}::text`, `%${term}`) : undefined;

// every term must match; those that rely on titles or ref codes have to match the same
// profile
const matchesSearch = (orgId: string, searchTerms: string[]) => {
  if (!searchTerms.length) return undefined;

  const patterns = searchTerms.map(toContainsPattern);
  const matchesName = (pattern: string) =>
    or(ilike(Candidates.firstName, pattern), ilike(Candidates.lastName, pattern));

  return or(
    // candidates without profiles can still be found by name
    and(...patterns.map(matchesName)),
    exists(
      db
        .select({ id: Profiles.id })
        .from(Profiles)
        .where(
          and(
            eq(Profiles.organizationId, orgId),
            eq(Profiles.candidateId, Candidates.id),
            ...patterns.map((pattern, index) =>
              or(
                matchesName(pattern),
                ilike(Profiles.title, pattern),
                matchesRefCode(searchTerms[index]),
              ),
            ),
          ),
        ),
    ),
  );
};

const createCandidatesRepo = (orgId: string) => {
  const baseFilter = eq(Candidates.organizationId, orgId);

  return {
    getPaginated: async ({
      limit,
      offset,
      sort = CANDIDATES_DEFAULT_SORT,
      status,
      searchTerms = [],
    }: GetPaginatedOptions) => {
      const dir = sort.order === SORT_ORDER.DESC ? desc : asc;
      const orderBy = [
        ...SORT_COLUMNS[sort.column].map((column) => dir(column)),
        // tie-breakers
        ...(sort.column === CANDIDATES_SORT_COLUMN.CREATED_AT
          ? []
          : [asc(Candidates.createdAt)]),
        asc(Candidates.id),
      ];

      const filter = and(
        baseFilter,
        status ? eq(Candidates.status, status) : undefined,
        matchesSearch(orgId, searchTerms),
      );

      const [rows, [{ total }]] = await Promise.all([
        db
          .select()
          .from(Candidates)
          .where(filter)
          .orderBy(...orderBy)
          .limit(limit)
          .offset(offset),
        db.select({ total: count() }).from(Candidates).where(filter),
      ]);

      return { rows, total };
    },
    getById: async (id: string) =>
      await db.query.Candidates.findFirst({
        where: and(baseFilter, eq(Candidates.id, id)),
      }),
    create: async ({
      firstName,
      lastName,
      email,
      sdrUserId,
    }: {
      firstName: string;
      lastName: string;
      email: string;
      sdrUserId: string;
    }) =>
      await db.transaction(async (tx) => {
        const [candidate] = await tx
          .insert(Candidates)
          .values({
            firstName,
            lastName,
            email,
            organizationId: orgId,
          })
          .returning();

        await tx
          .insert(CandidateSdrs)
          .values({ candidateId: candidate.id, userId: sdrUserId, orgId });

        return candidate;
      }),
    update: async (
      id: string,
      values: Partial<{
        firstName: string;
        lastName: string;
        city: string | null;
        state: string | null;
        country: string | null;
        availableFrom: string | null;
        openToRelocation: boolean | null;
        status: CandidateStatus;
        email: string;
        phone: string | null;
        workAuthorization: WorkAuthorization | null;
        payRateMin: number | null;
        payRateMax: number | null;
        payPercentage: number | null;
      }>,
    ) => {
      const [candidate] = await db
        .update(Candidates)
        .set({ ...values, updatedAt: new Date() })
        .where(and(baseFilter, eq(Candidates.id, id)))
        .returning();

      return candidate;
    },
    delete: async (id: string) => {
      // profiles (and their experiences) + education cascade in the DB
      const deleted = await db
        .delete(Candidates)
        .where(and(baseFilter, eq(Candidates.id, id)))
        .returning({ id: Candidates.id });

      return deleted.length > 0;
    },
  };
};

export const withCandidatesRepo = <T>(
  orgId: string,
  fn: (repo: ReturnType<typeof createCandidatesRepo>) => Promise<T>,
) => {
  const repo = createCandidatesRepo(orgId);
  return fn(repo);
};
