import { db } from '@/lib/db/client';
import { CandidateLocation } from '@/lib/data/candidates/candidateTypes';
import { EducationInput } from '@/lib/data/education/educationRules';
import { ExperienceInput } from '@/lib/data/experiences/experienceRules';
import { ExperienceSource } from '@/lib/data/experiences/experienceTypes';
import {
  decodeProfileCursor,
  encodeProfileCursor,
} from '@/lib/data/profiles/profileTransforms';
import { ProfileStatus } from '@/lib/data/profiles/profileTypes';
import {
  Candidates,
  Education,
  Experiences,
  Profiles,
  SharePageProfiles,
} from '@/lib/db/schema';
import {
  and,
  asc,
  count,
  countDistinct,
  desc,
  eq,
  getTableColumns,
  inArray,
  lt,
  ne,
  or,
} from 'drizzle-orm';

type GetAllOptions = {
  limit?: number;
  cursor?: string | null;
};

type FillIfBlank = {
  education: EducationInput[];
  location: CandidateLocation;
};

const LOCATION_KEYS = ['city', 'state', 'country'] as const;

// Nothing is filled when a value already there differs from the new one, so parts of two
// places are never mixed into one.
const getBlankLocationFields = (
  current: Record<(typeof LOCATION_KEYS)[number], string | null>,
  incoming: CandidateLocation,
) => {
  const agrees = LOCATION_KEYS.every(
    (key) => !current[key] || current[key].toLowerCase() === incoming[key]?.toLowerCase(),
  );
  const blanks: CandidateLocation = {};
  if (!agrees) return blanks;

  for (const key of LOCATION_KEYS) {
    if (!current[key] && incoming[key]) blanks[key] = incoming[key];
  }

  return blanks;
};

export const createProfilesRepo = (orgId: string) => {
  const baseFilter = eq(Profiles.organizationId, orgId);

  const removeFromSharePages = async (
    tx: Pick<typeof db, 'delete'>,
    profileIds: string[],
  ) => {
    if (profileIds.length) {
      await tx
        .delete(SharePageProfiles)
        .where(
          and(
            eq(SharePageProfiles.orgId, orgId),
            inArray(SharePageProfiles.profileId, profileIds),
          ),
        );
    }
  };

  // Adds what the candidate has none of and never replaces a value.
  const fillCandidateBlanks = async (
    tx: Pick<typeof db, 'select' | 'insert' | 'update'>,
    candidateId: string,
    { education, location }: FillIfBlank,
  ) => {
    const candidateFilter = and(
      eq(Candidates.organizationId, orgId),
      eq(Candidates.id, candidateId),
    );

    // The lock keeps two uploads for one candidate from both adding education.
    const [candidate] = await tx
      .select()
      .from(Candidates)
      .where(candidateFilter)
      .for('no key update');
    if (!candidate) return;

    const blankLocation = getBlankLocationFields(candidate, location);
    if (Object.keys(blankLocation).length) {
      await tx
        .update(Candidates)
        .set({ ...blankLocation, updatedAt: new Date() })
        .where(candidateFilter);
    }

    if (!education.length) return;

    const existing = await tx
      .select({ id: Education.id })
      .from(Education)
      .where(eq(Education.candidateId, candidateId))
      .limit(1);
    if (existing.length) return;

    await tx
      .insert(Education)
      .values(
        education.map((entry, orderIndex) => ({ ...entry, candidateId, orderIndex })),
      );
  };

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
    // Any status, for the request email.
    getWithCandidateNamesByIds: async (ids: string[]) =>
      ids.length
        ? await db
            .select({
              id: Profiles.id,
              title: Profiles.title,
              candidateId: Profiles.candidateId,
              firstName: Candidates.firstName,
              lastName: Candidates.lastName,
            })
            .from(Profiles)
            .innerJoin(Candidates, eq(Profiles.candidateId, Candidates.id))
            .where(and(baseFilter, inArray(Profiles.id, ids)))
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
    // Used in share pages, in the order they were added. A page that hides names never
    // reads them.
    getPublishedForSharePage: async (
      sharePageId: string,
      { withNames }: { withNames: boolean },
    ) =>
      await db
        .select({
          ...withCandidateColumns,
          ...(withNames
            ? { firstName: Candidates.firstName, lastName: Candidates.lastName }
            : {}),
        })
        .from(SharePageProfiles)
        .innerJoin(
          Profiles,
          and(
            eq(SharePageProfiles.profileId, Profiles.id),
            eq(SharePageProfiles.orgId, Profiles.organizationId),
          ),
        )
        .innerJoin(Candidates, eq(Profiles.candidateId, Candidates.id))
        .where(
          and(
            baseFilter,
            eq(SharePageProfiles.sharePageId, sharePageId),
            eq(Profiles.status, ProfileStatus.PUBLISHED),
          ),
        )
        .orderBy(SharePageProfiles.addedAt, SharePageProfiles.profileId),
    countAll: async () => {
      const [{ total }] = await db
        .select({ total: count() })
        .from(Profiles)
        .where(and(baseFilter, eq(Profiles.status, ProfileStatus.PUBLISHED)));

      return total;
    },
    countSharePages: async (profileId: string) => {
      const [{ total }] = await db
        .select({ total: count() })
        .from(SharePageProfiles)
        .where(
          and(
            eq(SharePageProfiles.orgId, orgId),
            eq(SharePageProfiles.profileId, profileId),
          ),
        );

      return total;
    },
    countSharePagesByCandidateId: async (candidateId: string) => {
      const [{ total }] = await db
        .select({ total: countDistinct(SharePageProfiles.sharePageId) })
        .from(SharePageProfiles)
        .innerJoin(
          Profiles,
          and(
            eq(SharePageProfiles.profileId, Profiles.id),
            eq(SharePageProfiles.orgId, Profiles.organizationId),
          ),
        )
        .where(and(baseFilter, eq(Profiles.candidateId, candidateId)));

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
      skills,
      experiences,
      fillIfBlank,
    }: {
      candidateId: string;
      title: string;
      billRateMin?: number;
      billRateMax?: number;
      bio?: string;
      skills?: string[];
      experiences?: (ExperienceInput & { source: ExperienceSource })[];
      fillIfBlank?: FillIfBlank;
    }) =>
      await db.transaction(async (tx) => {
        const [profile] = await tx
          .insert(Profiles)
          .values({
            candidateId,
            title,
            billRateMin,
            billRateMax,
            bio,
            skills,
            organizationId: orgId,
          })
          .returning();

        if (experiences?.length) {
          await tx
            .insert(Experiences)
            .values(
              experiences.map((experience) => ({ ...experience, profileId: profile.id })),
            );
        }

        if (fillIfBlank) {
          await fillCandidateBlanks(tx, candidateId, fillIfBlank);
        }

        return profile;
      }),
    // Copies the profile's rate, summary, skills and experiences as a new draft on the
    // same candidate; undefined when the source isn't one of that candidate's profiles.
    // It lives here because Experiences has no organizationId: only the profile lookup
    // checks that the source belongs to this org.
    copy: async (
      sourceId: string,
      { candidateId, title }: { candidateId: string; title: string },
    ) =>
      await db.transaction(async (tx) => {
        const [source] = await tx
          .select()
          .from(Profiles)
          .where(
            and(
              baseFilter,
              eq(Profiles.id, sourceId),
              eq(Profiles.candidateId, candidateId),
            ),
          );

        if (!source) {
          return undefined;
        }

        const [profile] = await tx
          .insert(Profiles)
          .values({
            candidateId,
            title,
            billRateMin: source.billRateMin,
            billRateMax: source.billRateMax,
            bio: source.bio,
            skills: source.skills,
            organizationId: orgId,
          })
          .returning();

        const experiences = await tx
          .select()
          .from(Experiences)
          .where(eq(Experiences.profileId, source.id));

        if (experiences.length) {
          await tx.insert(Experiences).values(
            experiences.map((experience) => ({
              profileId: profile.id,
              title: experience.title,
              company: experience.company,
              startDate: experience.startDate,
              endDate: experience.endDate,
              isCurrent: experience.isCurrent,
              description: experience.description,
              locationText: experience.locationText,
              city: experience.city,
              state: experience.state,
              country: experience.country,
              locationType: experience.locationType,
              source: experience.source,
            })),
          );
        }

        return profile;
      }),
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
    ) =>
      await db.transaction(async (tx) => {
        const [profile] = await tx
          .update(Profiles)
          .set(values)
          .where(and(baseFilter, eq(Profiles.id, id)))
          .returning();

        // A profile that stops being published leaves every share page and doesn't
        // return if it is republished.
        if (profile && values.status && values.status !== ProfileStatus.PUBLISHED) {
          await removeFromSharePages(tx, [profile.id]);
        }

        return profile;
      }),
    delete: async (id: string) => {
      await db.delete(Profiles).where(and(baseFilter, eq(Profiles.id, id)));
    },
    // Deactivating a candidate pulls their published profiles from the public page and
    // from every share page; returns the ids so callers can revalidate those profile
    // routes.
    archiveByCandidateId: async (candidateId: string) =>
      await db.transaction(async (tx) => {
        const rows = await tx
          .update(Profiles)
          .set({ status: ProfileStatus.ARCHIVED })
          .where(
            and(
              baseFilter,
              eq(Profiles.candidateId, candidateId),
              ne(Profiles.status, ProfileStatus.ARCHIVED),
            ),
          )
          .returning({ id: Profiles.id });

        const ids = rows.map((row) => row.id);
        await removeFromSharePages(tx, ids);

        return ids;
      }),
  };
};

export const withProfilesRepo = <T>(
  orgId: string,
  fn: (repo: ReturnType<typeof createProfilesRepo>) => Promise<T>,
) => {
  const repo = createProfilesRepo(orgId);
  return fn(repo);
};
