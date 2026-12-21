import { db } from '@/lib/db/client';
import {
  CandidateLocation,
  CandidateName,
  CandidateUpdate,
  ResumeName,
} from '@/lib/data/candidates/candidateTypes';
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

type ResumeCandidateValues = {
  name?: ResumeName;
  email?: string;
  education: EducationInput[];
  location: CandidateLocation;
};

const LOCATION_KEYS = ['city', 'state', 'country'] as const;

type LocationColumns = Record<(typeof LOCATION_KEYS)[number], string | null>;

type CandidateColumns = CandidateName & LocationColumns & { email: string };

type EducationColumns = {
  id: string;
  degree: EducationInput['degree'];
  school: string | null;
  fieldOfStudy: string | null;
};

const isSameText = (a?: string | null, b?: string | null) =>
  a?.toLowerCase() === b?.toLowerCase();

const isDifferentPlace = (current: string | null, incoming?: string) =>
  Boolean(current && incoming && !isSameText(current, incoming));

const isSameName = (a: string, b: string) =>
  isSameText(a.replace(/’/g, "'"), b.replace(/’/g, "'"));

const getNameUpdates = (
  current: CandidateName,
  incoming?: ResumeName,
): CandidateUpdate[] => {
  if (!incoming) return [];

  const isSameFirst = [incoming.firstName, incoming.nickname].some(
    (name) => name && isSameName(current.firstName, name),
  );
  const isSameLast = isSameName(current.lastName, incoming.lastName);
  if (isSameFirst && isSameLast) return [];

  const from = { firstName: current.firstName, lastName: current.lastName };
  const to = {
    firstName: isSameFirst ? current.firstName : incoming.firstName,
    lastName: isSameLast ? current.lastName : incoming.lastName,
  };

  return [{ key: 'name', field: 'name', from, to }];
};

const getEmailUpdates = (current: string, incoming?: string): CandidateUpdate[] => {
  if (!incoming || isSameText(current, incoming)) return [];

  return [{ key: 'email', field: 'email', from: current, to: incoming }];
};

// A new country drops the old state and city, and a new state drops the old city, so parts
// of two places are never mixed into one.
const mergeLocation = (
  current: LocationColumns,
  incoming: CandidateLocation,
): CandidateLocation => {
  const isNewCountry = isDifferentPlace(current.country, incoming.country);
  const isNewState = isNewCountry || isDifferentPlace(current.state, incoming.state);
  const kept = {
    city: isNewState ? null : current.city,
    state: isNewCountry ? null : current.state,
    country: current.country,
  };

  return {
    city: incoming.city ?? kept.city ?? undefined,
    state: incoming.state ?? kept.state ?? undefined,
    country: incoming.country ?? kept.country ?? undefined,
  };
};

const getLocationUpdates = (
  current: LocationColumns,
  incoming: CandidateLocation,
): CandidateUpdate[] => {
  const to = mergeLocation(current, incoming);
  if (LOCATION_KEYS.every((key) => isSameText(current[key], to[key]))) return [];

  const from = {
    city: current.city ?? undefined,
    state: current.state ?? undefined,
    country: current.country ?? undefined,
  };

  return [{ key: 'location', field: 'location', from, to }];
};

const isSameSchool = (a: EducationColumns | EducationInput, b: EducationInput) =>
  a.degree === b.degree && isSameText(a.school, b.school);

const isSameEducation = (a: EducationColumns | EducationInput, b: EducationInput) =>
  isSameSchool(a, b) && isSameText(a.fieldOfStudy, b.fieldOfStudy);

const getEducationUpdates = (current: EducationColumns[], incoming: EducationInput[]) => {
  // an entry the resume repeats as it is can't also be the one another entry changes
  const changeable = current.filter(
    (row) => !incoming.some((entry) => isSameEducation(row, entry)),
  );
  const updates: CandidateUpdate[] = [];
  const existing = current.map(({ degree, school, fieldOfStudy }) => ({
    degree,
    school: school ?? undefined,
    fieldOfStudy: fieldOfStudy ?? undefined,
  }));

  incoming.forEach((entry, index) => {
    const isListed =
      current.some((row) => isSameEducation(row, entry)) ||
      incoming.slice(0, index).some((earlier) => isSameEducation(earlier, entry));
    if (isListed) return;

    const position = changeable.findIndex((row) => isSameSchool(row, entry));
    const [row] = position === -1 ? [] : changeable.splice(position, 1);

    updates.push({
      // the row id stops an accepted addition from saving as an overwrite, when a matching
      // entry was added while the dialog was open
      key: `education-${index}-${row?.id ?? 'new'}`,
      field: 'education',
      id: row?.id,
      previousFieldOfStudy: row?.fieldOfStudy ?? undefined,
      existing: row ? undefined : existing,
      to: entry,
    });
  });

  return updates;
};

// Changes and additions only: apart from a moved location (see `mergeLocation`), what the
// resume leaves out stays as it is.
const compareWithCandidate = (
  candidate: CandidateColumns,
  education: EducationColumns[],
  incoming: ResumeCandidateValues,
) => [
  ...getNameUpdates(candidate, incoming.name),
  ...getEmailUpdates(candidate.email, incoming.email),
  ...getLocationUpdates(candidate, incoming.location),
  ...getEducationUpdates(education, incoming.education),
];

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

  const findEducation = (client: Pick<typeof db, 'select'>, candidateId: string) =>
    client
      .select()
      .from(Education)
      .where(eq(Education.candidateId, candidateId))
      .orderBy(asc(Education.orderIndex));

  // Writes only the additions and changes that the SDR accepted.
  const applyCandidateUpdates = async (
    tx: Pick<typeof db, 'select' | 'insert' | 'update'>,
    candidateId: string,
    { accepted, ...incoming }: ResumeCandidateValues & { accepted: string[] },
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

    const education = await findEducation(tx, candidateId);
    let orderIndex = Math.max(-1, ...education.map((row) => row.orderIndex)) + 1;

    for (const update of compareWithCandidate(candidate, education, incoming)) {
      if (!accepted.includes(update.key)) continue;

      if (update.field === 'name') {
        await tx
          .update(Candidates)
          .set({ ...update.to, updatedAt: new Date() })
          .where(candidateFilter);
      } else if (update.field === 'email') {
        await tx
          .update(Candidates)
          .set({ email: update.to, updatedAt: new Date() })
          .where(candidateFilter);
      } else if (update.field === 'location') {
        const { city = null, state = null, country = null } = update.to;
        await tx
          .update(Candidates)
          .set({ city, state, country, updatedAt: new Date() })
          .where(candidateFilter);
      } else if (update.id) {
        await tx
          .update(Education)
          .set(update.to)
          .where(
            and(eq(Education.candidateId, candidateId), eq(Education.id, update.id)),
          );
      } else {
        await tx.insert(Education).values({ ...update.to, candidateId, orderIndex });
        orderIndex += 1;
      }
    }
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
    // Used in public page, only lists published profiles.
    getPublishedCards: async () =>
      await db
        .select({
          id: Profiles.id,
          title: Profiles.title,
          skills: Profiles.skills,
          billRateMin: Profiles.billRateMin,
          billRateMax: Profiles.billRateMax,
          candidate: {
            city: Candidates.city,
            state: Candidates.state,
            country: Candidates.country,
            availableFrom: Candidates.availableFrom,
          },
        })
        .from(Profiles)
        .innerJoin(Candidates, eq(Profiles.candidateId, Candidates.id))
        .where(and(baseFilter, eq(Profiles.status, ProfileStatus.PUBLISHED)))
        .orderBy(desc(Profiles.createdAt), desc(Profiles.id)),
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
    findCandidateUpdates: async (
      candidate: CandidateColumns & { id: string },
      incoming: ResumeCandidateValues,
    ) => compareWithCandidate(candidate, await findEducation(db, candidate.id), incoming),
    create: async ({
      candidateId,
      title,
      billRateMin,
      billRateMax,
      bio,
      skills,
      experiences,
      candidateUpdates,
    }: {
      candidateId: string;
      title: string;
      billRateMin?: number;
      billRateMax?: number;
      bio?: string;
      skills?: string[];
      experiences?: (ExperienceInput & { source: ExperienceSource })[];
      candidateUpdates?: ResumeCandidateValues & { accepted: string[] };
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

        if (candidateUpdates?.accepted.length) {
          await applyCandidateUpdates(tx, candidateId, candidateUpdates);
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
