import { db } from '@/lib/db/client';
import {
  decodeProfileCursor,
  encodeProfileCursor,
} from '@/lib/data/profiles/profileTransforms';
import { ProfileStatus } from '@/lib/data/profiles/profileTypes';
import { Candidates, Experiences, Profiles } from '@/lib/db/schema';
import { and, asc, count, desc, eq, getTableColumns, inArray, lt, or } from 'drizzle-orm';

type GetAllOptions = {
  limit?: number;
  cursor?: string | null;
};

export const createProfilesRepo = (orgId: string) => {
  const baseFilter = eq(Profiles.organizationId, orgId);

  const withCandidateColumns = {
    ...getTableColumns(Profiles),
    candidate: {
      id: Profiles.candidateId,
      city: Candidates.city,
      state: Candidates.state,
      country: Candidates.country,
      availableFrom: Candidates.availableFrom,
      openToRelocation: Candidates.openToRelocation,
    },
  };

  return {
    getByCandidateIds: async (candidateIds: string[]) =>
      candidateIds.length
        ? await db
            .select({
              id: Profiles.id,
              candidateId: Profiles.candidateId,
              title: Profiles.title,
            })
            .from(Profiles)
            .where(and(baseFilter, inArray(Profiles.candidateId, candidateIds)))
            .orderBy(asc(Profiles.createdAt))
        : [],
    getExperienceDates: async (profileIds: string[]) =>
      profileIds.length
        ? await db
            .select({
              profileId: Experiences.profileId,
              startDate: Experiences.startDate,
              endDate: Experiences.endDate,
            })
            .from(Experiences)
            .innerJoin(Profiles, eq(Experiences.profileId, Profiles.id))
            .where(and(baseFilter, inArray(Experiences.profileId, profileIds)))
        : [],
    // Used in public page, only lists published profiles.
    getAllWithCandidate: async ({ limit = 20, cursor }: GetAllOptions = {}) => {
      // Newest-first with an id tie-breaker keeps the keyset stable when
      // profiles share a createdAt timestamp.
      const after = cursor ? decodeProfileCursor(cursor) : null;
      const cursorFilter = after
        ? or(
            lt(Profiles.createdAt, after.createdAt),
            and(eq(Profiles.createdAt, after.createdAt), lt(Profiles.id, after.id)),
          )
        : undefined;

      const rows = await db
        .select(withCandidateColumns)
        .from(Profiles)
        .leftJoin(Candidates, eq(Profiles.candidateId, Candidates.id))
        .where(
          and(baseFilter, eq(Profiles.status, ProfileStatus.PUBLISHED), cursorFilter),
        )
        .orderBy(desc(Profiles.createdAt), desc(Profiles.id))
        .limit(limit);

      const lastRow = rows.at(-1);

      return {
        rows,
        nextCursor:
          rows.length === limit && lastRow
            ? encodeProfileCursor(lastRow.createdAt, lastRow.id)
            : null,
      };
    },
    // Any status: which of these profiles exist in this agency.
    getExistingIds: async (ids: string[]) =>
      ids.length
        ? (
            await db
              .select({ id: Profiles.id })
              .from(Profiles)
              .where(and(baseFilter, inArray(Profiles.id, ids)))
          ).map((row) => row.id)
        : [],
    // Used in public page, only lists published profiles.
    getPublishedWithCandidateByIds: async (ids: string[]) =>
      ids.length
        ? await db
            .select(withCandidateColumns)
            .from(Profiles)
            .leftJoin(Candidates, eq(Profiles.candidateId, Candidates.id))
            .where(
              and(
                baseFilter,
                eq(Profiles.status, ProfileStatus.PUBLISHED),
                inArray(Profiles.id, ids),
              ),
            )
        : [],
    countAll: async () => {
      const [{ total }] = await db
        .select({ total: count() })
        .from(Profiles)
        .where(and(baseFilter, eq(Profiles.status, ProfileStatus.PUBLISHED)));

      return total;
    },
    getByCandidateId: async (candidateId: string) =>
      await db.query.Profiles.findMany({
        where: (fields) => and(baseFilter, eq(fields.candidateId, candidateId)),
      }),
    getById: async (id: string, { status }: { status?: ProfileStatus } = {}) =>
      await db.query.Profiles.findFirst({
        where: and(
          baseFilter,
          eq(Profiles.id, id),
          status ? eq(Profiles.status, status) : undefined,
        ),
      }),
    create: async ({
      candidateId,
      title,
      billRateMin,
      billRateMax,
      bio,
    }: {
      candidateId: string;
      title: string;
      billRateMin?: number;
      billRateMax?: number;
      bio?: string;
    }) => {
      const [profile] = await db
        .insert(Profiles)
        .values({
          candidateId,
          title,
          billRateMin,
          billRateMax,
          bio,
          organizationId: orgId,
        })
        .returning();

      return profile;
    },
    update: async (
      id: string,
      values: Partial<{
        title: string;
        billRateMin: number | null;
        billRateMax: number | null;
        bio: string | null;
        skills: string[];
        status: ProfileStatus;
      }>,
    ) => {
      const [profile] = await db
        .update(Profiles)
        .set(values)
        .where(and(baseFilter, eq(Profiles.id, id)))
        .returning();

      return profile;
    },
    delete: async (id: string) => {
      await db.delete(Profiles).where(and(baseFilter, eq(Profiles.id, id)));
    },
    // Deactivating a candidate pulls their published profiles from the public page;
    // returns the ids so callers can revalidate those profile routes.
    unpublishByCandidateId: async (candidateId: string) => {
      const rows = await db
        .update(Profiles)
        .set({ status: ProfileStatus.DRAFT })
        .where(
          and(
            baseFilter,
            eq(Profiles.candidateId, candidateId),
            eq(Profiles.status, ProfileStatus.PUBLISHED),
          ),
        )
        .returning({ id: Profiles.id });

      return rows.map((row) => row.id);
    },
  };
};

export const withProfilesRepo = <T>(
  orgId: string,
  fn: (repo: ReturnType<typeof createProfilesRepo>) => Promise<T>,
) => {
  const repo = createProfilesRepo(orgId);
  return fn(repo);
};
