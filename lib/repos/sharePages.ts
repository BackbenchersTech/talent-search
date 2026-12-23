import { POSTGRES_ERROR_CODE } from '@/lib/constants/postgres';
import { generatePasscode } from '@/lib/data/sharePages/passcode';
import { ProfileStatus } from '@/lib/data/profiles/profileTypes';
import {
  MAX_SHARE_PAGE_PROFILES,
  ShareAccess,
  SharePageStatus,
} from '@/lib/data/sharePages/sharePageTypes';
import { db } from '@/lib/db/client';
import {
  Candidates,
  Profiles,
  SharePageProfiles,
  SharePageRecipients,
  SharePages,
  Users,
} from '@/lib/db/schema';
import { matchesProfileTerms } from '@/lib/repos/profileSearch';
import { and, desc, eq, inArray, sql } from 'drizzle-orm';

type SharePageRow = typeof SharePages.$inferSelect;

type PageValues = {
  title: string;
  slug: string;
  showCandidateNames: boolean;
  access: ShareAccess;
};

const SLUG_UNIQUE_CONSTRAINT = 'share_pages_organization_id_slug_unique';

const isSlugTaken = (error: unknown) => {
  const { code, constraint_name } = ((error as { cause?: unknown })?.cause ?? error) as {
    code?: string;
    constraint_name?: string;
  };

  return (
    code === POSTGRES_ERROR_CODE.UNIQUE_VIOLATION &&
    constraint_name === SLUG_UNIQUE_CONSTRAINT
  );
};

// The transaction has to roll back on a taken slug, so the error is caught outside it.
const catchSlugTaken = async <T>(fn: () => Promise<T>) => {
  try {
    return await fn();
  } catch (error) {
    if (isSlugTaken(error)) {
      return { error: 'slug_taken' } as const;
    }

    throw error;
  }
};

export const createSharePagesRepo = (orgId: string) => {
  const baseFilter = eq(SharePages.orgId, orgId);
  const pageFilter = (id: string) => and(baseFilter, eq(SharePages.id, id));

  // The moddatetime trigger sets updated_at; the update only has to happen.
  const touchPage = async (tx: Pick<typeof db, 'update'>, id: string) => {
    await tx
      .update(SharePages)
      .set({ updatedAt: sql`now()` })
      .where(pageFilter(id));
  };

  const profileCount = sql<number>`(
    select count(*)::int
    from ${SharePageProfiles}
    where ${SharePageProfiles.sharePageId} = ${SharePages.id}
  )`;

  // Removals and additions are one change, so the limit counts what the page holds
  // afterwards (swapping profiles on a full page works) and a refused change removes
  // nothing.
  const updateProfiles = async (
    id: string,
    { add, remove }: { add: string[]; remove: string[] },
  ) =>
    await db.transaction(async (tx) => {
      const [page] = await tx
        .select({ id: SharePages.id })
        .from(SharePages)
        .where(pageFilter(id))
        .for('update');

      if (!page) {
        return { error: 'not_found' } as const;
      }

      const requested = [...new Set(add)];
      const published = requested.length
        ? (
            await tx
              .select({ id: Profiles.id })
              .from(Profiles)
              .where(
                and(
                  eq(Profiles.organizationId, orgId),
                  eq(Profiles.status, ProfileStatus.PUBLISHED),
                  inArray(Profiles.id, requested),
                ),
              )
          ).map((row) => row.id)
        : [];

      const onPage = new Set(
        (
          await tx
            .select({ profileId: SharePageProfiles.profileId })
            .from(SharePageProfiles)
            .where(eq(SharePageProfiles.sharePageId, id))
        ).map((row) => row.profileId),
      );

      const toAdd = published.filter((profileId) => !onPage.has(profileId));
      const toRemove = [...new Set(remove)].filter((profileId) => onPage.has(profileId));

      if (onPage.size - toRemove.length + toAdd.length > MAX_SHARE_PAGE_PROFILES) {
        return { error: 'limit' } as const;
      }

      if (toRemove.length) {
        await tx
          .delete(SharePageProfiles)
          .where(
            and(
              eq(SharePageProfiles.orgId, orgId),
              eq(SharePageProfiles.sharePageId, id),
              inArray(SharePageProfiles.profileId, toRemove),
            ),
          );
      }

      if (toAdd.length) {
        await tx
          .insert(SharePageProfiles)
          .values(toAdd.map((profileId) => ({ sharePageId: id, profileId, orgId })));
      }

      if (toRemove.length || toAdd.length) {
        await touchPage(tx, id);
      }

      return {
        added: toAdd.length,
        removed: toRemove.length,
        skipped: requested.length - published.length,
      };
    });

  return {
    getAll: async () =>
      await db
        .select({
          page: SharePages,
          profileCount,
          creatorName: Users.name,
          creatorEmail: Users.email,
        })
        .from(SharePages)
        .leftJoin(Users, eq(SharePages.createdBy, Users.id))
        .where(baseFilter)
        .orderBy(desc(SharePages.updatedAt), desc(SharePages.id)),
    getAllForProfile: async (profileId: string) => {
      const hasProfile = sql<boolean>`exists (
        select 1
        from ${SharePageProfiles}
        where ${SharePageProfiles.sharePageId} = ${SharePages.id}
          and ${SharePageProfiles.profileId} = ${profileId}
      )`;

      return await db
        .select({ page: SharePages, hasProfile })
        .from(SharePages)
        .where(baseFilter)
        .orderBy(desc(hasProfile), desc(SharePages.updatedAt), desc(SharePages.id));
    },
    getById: async (id: string) => {
      const [page] = await db.select().from(SharePages).where(pageFilter(id));

      return page;
    },
    getBySlug: async (slug: string) => {
      const [page] = await db
        .select()
        .from(SharePages)
        .where(and(baseFilter, eq(SharePages.slug, slug)));

      return page;
    },
    getProfileIds: async (id: string) =>
      (
        await db
          .select({ profileId: SharePageProfiles.profileId })
          .from(SharePageProfiles)
          .where(
            and(
              eq(SharePageProfiles.orgId, orgId),
              eq(SharePageProfiles.sharePageId, id),
            ),
          )
          .orderBy(SharePageProfiles.addedAt, SharePageProfiles.profileId)
      ).map((row) => row.profileId),
    getProfiles: async (id: string) =>
      await db
        .select({
          id: Profiles.id,
          candidateId: Profiles.candidateId,
          title: Profiles.title,
          firstName: Candidates.firstName,
          lastName: Candidates.lastName,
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
          and(eq(SharePageProfiles.orgId, orgId), eq(SharePageProfiles.sharePageId, id)),
        )
        .orderBy(SharePageProfiles.addedAt, SharePageProfiles.profileId),
    // Published profiles of the agency, by candidate name, with whether each is already
    // on this page.
    searchPublishedProfiles: async (
      id: string,
      {
        searchTerms,
        limit,
        offset,
      }: { searchTerms: string[]; limit: number; offset: number },
    ) =>
      await db
        .select({
          id: Profiles.id,
          candidateId: Profiles.candidateId,
          title: Profiles.title,
          firstName: Candidates.firstName,
          lastName: Candidates.lastName,
          onPage: sql<boolean>`exists (
            select 1
            from ${SharePageProfiles}
            where ${SharePageProfiles.orgId} = ${orgId}
              and ${SharePageProfiles.sharePageId} = ${id}
              and ${SharePageProfiles.profileId} = ${Profiles.id}
          )`,
        })
        .from(Profiles)
        .innerJoin(Candidates, eq(Profiles.candidateId, Candidates.id))
        .where(
          and(
            eq(Profiles.organizationId, orgId),
            eq(Profiles.status, ProfileStatus.PUBLISHED),
            matchesProfileTerms(searchTerms),
          ),
        )
        .orderBy(
          Candidates.firstName,
          Candidates.lastName,
          Profiles.createdAt,
          Profiles.id,
        )
        .limit(limit)
        .offset(offset),
    create: async ({ userId, ...values }: PageValues & { userId: string }) =>
      await catchSlugTaken(async () => {
        const [page] = await db
          .insert(SharePages)
          .values({
            ...values,
            orgId,
            createdBy: userId,
            passcode: values.access === ShareAccess.PRIVATE ? generatePasscode() : null,
          })
          .returning();

        return { page };
      }),
    createWithProfile: async ({
      userId,
      profileId,
      ...values
    }: PageValues & { userId: string; profileId: string }) =>
      await catchSlugTaken(
        async () =>
          await db.transaction(async (tx) => {
            const [profile] = await tx
              .select({ id: Profiles.id })
              .from(Profiles)
              .where(
                and(
                  eq(Profiles.organizationId, orgId),
                  eq(Profiles.status, ProfileStatus.PUBLISHED),
                  eq(Profiles.id, profileId),
                ),
              );

            if (!profile) {
              return { error: 'profile_unavailable' } as const;
            }

            const [page] = await tx
              .insert(SharePages)
              .values({
                ...values,
                orgId,
                createdBy: userId,
                status: SharePageStatus.PUBLISHED,
                passcode:
                  values.access === ShareAccess.PRIVATE ? generatePasscode() : null,
              })
              .returning();

            await tx
              .insert(SharePageProfiles)
              .values({ sharePageId: page.id, profileId, orgId });

            return { page };
          }),
      ),
    // Turning access back to private issues a new passcode, so cookies from an earlier
    // one stay invalid.
    update: async (id: string, values: Partial<PageValues>) =>
      await catchSlugTaken(
        async () =>
          await db.transaction(async (tx) => {
            const [existing] = await tx
              .select()
              .from(SharePages)
              .where(pageFilter(id))
              .for('update');

            if (!existing) {
              return { error: 'not_found' } as const;
            }

            const access = values.access ?? existing.access;

            if (access === ShareAccess.OPEN) {
              const [recipient] = await tx
                .select({ id: SharePageRecipients.id })
                .from(SharePageRecipients)
                .where(eq(SharePageRecipients.sharePageId, id))
                .limit(1);

              if (recipient) {
                return { error: 'has_recipients' } as const;
              }
            }

            const passcode =
              access === ShareAccess.PRIVATE
                ? (existing.passcode ?? generatePasscode())
                : null;

            const [page] = await tx
              .update(SharePages)
              .set({ ...values, passcode })
              .where(pageFilter(id))
              .returning();

            return { page };
          }),
      ),
    regeneratePasscode: async (id: string) => {
      const [page] = await db
        .update(SharePages)
        .set({ passcode: generatePasscode() })
        .where(and(pageFilter(id), eq(SharePages.access, ShareAccess.PRIVATE)))
        .returning();

      return page as SharePageRow | undefined;
    },
    // The row is locked before the profiles are counted, so a change to the page's
    // profiles that is still in flight finishes first and the count includes it. Already
    // published is a success that changes nothing (and leaves updated_at alone).
    publish: async (id: string) =>
      await db.transaction(async (tx) => {
        const [page] = await tx
          .select()
          .from(SharePages)
          .where(pageFilter(id))
          .for('update');

        if (!page) {
          return { error: 'not_found' } as const;
        }

        if (page.status === SharePageStatus.PUBLISHED) {
          return { page };
        }

        const [{ count }] = await tx
          .select({ count: sql<number>`count(*)::int` })
          .from(SharePageProfiles)
          .where(eq(SharePageProfiles.sharePageId, id));

        if (!count) {
          return { error: 'no_profiles' } as const;
        }

        const [published] = await tx
          .update(SharePages)
          .set({ status: SharePageStatus.PUBLISHED })
          .where(pageFilter(id))
          .returning();

        return { page: published };
      }),
    // The profiles, settings and passcode are kept, so publishing again brings the same
    // link back.
    unpublish: async (id: string) =>
      await db.transaction(async (tx) => {
        const [page] = await tx
          .select()
          .from(SharePages)
          .where(pageFilter(id))
          .for('update');

        if (!page) {
          return { error: 'not_found' } as const;
        }

        if (page.status === SharePageStatus.DRAFT) {
          return { page };
        }

        const [draft] = await tx
          .update(SharePages)
          .set({ status: SharePageStatus.DRAFT })
          .where(pageFilter(id))
          .returning();

        return { page: draft };
      }),
    delete: async (id: string) => {
      await db.delete(SharePages).where(pageFilter(id));
    },
    updateProfiles,
    // Only published profiles of this agency are added; the others are counted as
    // skipped (profiles already on the page are neither). The page row is locked so two
    // requests can't both pass the limit check.
    addProfiles: (id: string, profileIds: string[]) =>
      updateProfiles(id, { add: profileIds, remove: [] }),
    removeProfile: async (id: string, profileId: string) => {
      await db.transaction(async (tx) => {
        const removed = await tx
          .delete(SharePageProfiles)
          .where(
            and(
              eq(SharePageProfiles.orgId, orgId),
              eq(SharePageProfiles.sharePageId, id),
              eq(SharePageProfiles.profileId, profileId),
            ),
          )
          .returning({ profileId: SharePageProfiles.profileId });

        if (removed.length) {
          await touchPage(tx, id);
        }
      });
    },
  };
};

export const withSharePagesRepo = <T>(
  orgId: string,
  fn: (repo: ReturnType<typeof createSharePagesRepo>) => Promise<T>,
) => {
  const repo = createSharePagesRepo(orgId);
  return fn(repo);
};
