import type { RequestType, ReviewOutcome } from '@/lib/data/requests/requestTypes';
import type { RecipientDecision } from '@/lib/data/sharePages/sharePageTypes';
import { db } from '@/lib/db/client';
import {
  Candidates,
  CandidateSdrs,
  Memberships,
  Profiles,
  RequestProfiles,
  RequestReads,
  Requests,
  SharePageRecipients,
  SharePages,
} from '@/lib/db/schema';
import {
  and,
  asc,
  count,
  desc,
  eq,
  exists,
  inArray,
  isNotNull,
  isNull,
  ne,
  notExists,
  or,
  sql,
  type SQL,
} from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';

export const createRequestsRepo = (orgId: string) => {
  const baseFilter = eq(Requests.orgId, orgId);
  const reviewFilter = (sharePageId: string) =>
    and(
      baseFilter,
      eq(Requests.sharePageId, sharePageId),
      isNotNull(Requests.recipientId),
      isNotNull(Requests.reviewOutcome),
    );

  // The inbox shows only a recipient's latest review. Removing the recipient clears
  // `recipientId`, so their reviews can no longer be grouped and all show again.
  const Newer = alias(Requests, 'newer');
  const listFilter = and(
    baseFilter,
    notExists(
      db
        .select({ id: Newer.id })
        .from(Newer)
        .where(
          and(
            eq(Requests.type, 'review'),
            eq(Newer.type, 'review'),
            eq(Newer.orgId, orgId),
            eq(Newer.recipientId, Requests.recipientId),
            sql`(${Newer.createdAt}, ${Newer.id}) > (${Requests.createdAt}, ${Requests.id})`,
          ),
        ),
    ),
  );

  // Owners are worked out when read, and only members count. A review belongs to
  // whoever added the recipient, else the page's creator. Other requests belong to the
  // SDRs of the profiles' candidates. Super admins get whatever has no owner, including
  // a request with any profile that has no SDR.
  const ownedBy = (userId: string, isSuperAdmin: boolean) => {
    const members = db
      .select({ userId: Memberships.userId })
      .from(Memberships)
      .where(eq(Memberships.orgId, orgId));
    const reviewOwner = sql`coalesce(
      ${db
        .select({ userId: SharePageRecipients.createdBy })
        .from(SharePageRecipients)
        .where(
          and(
            eq(SharePageRecipients.id, Requests.recipientId),
            inArray(SharePageRecipients.createdBy, members),
          ),
        )},
      ${db
        .select({ userId: SharePages.createdBy })
        .from(SharePages)
        .where(
          and(
            eq(SharePages.id, Requests.sharePageId),
            inArray(SharePages.createdBy, members),
          ),
        )}
    )`;
    const profileLines = (condition: SQL) =>
      db
        .select({ id: RequestProfiles.id })
        .from(RequestProfiles)
        .leftJoin(Profiles, eq(Profiles.id, RequestProfiles.profileId))
        .leftJoin(CandidateSdrs, eq(CandidateSdrs.candidateId, Profiles.candidateId))
        .where(and(eq(RequestProfiles.requestId, Requests.id), condition));

    return or(
      and(
        eq(Requests.type, 'review'),
        or(
          sql`${reviewOwner} = ${userId}`,
          isSuperAdmin ? sql`${reviewOwner} is null` : undefined,
        ),
      ),
      and(
        ne(Requests.type, 'review'),
        or(
          exists(profileLines(eq(CandidateSdrs.userId, userId))),
          isSuperAdmin
            ? or(
                notExists(profileLines(sql`true`)),
                exists(profileLines(isNull(CandidateSdrs.userId))),
              )
            : undefined,
        ),
      ),
    );
  };

  return {
    getPaginated: async ({
      limit,
      offset,
      readerId,
      owner,
    }: {
      limit: number;
      offset: number;
      readerId: string;
      // left out to list everyone's
      owner?: { userId: string; isSuperAdmin: boolean };
    }) => {
      const filter = and(
        listFilter,
        owner ? ownedBy(owner.userId, owner.isSuperAdmin) : undefined,
      );
      const [rows, [{ total }]] = await Promise.all([
        db
          .select({
            id: Requests.id,
            name: Requests.name,
            email: Requests.email,
            type: Requests.type,
            reviewOutcome: Requests.reviewOutcome,
            createdAt: Requests.createdAt,
            sharePageTitle: SharePages.title,
            readAt: RequestReads.readAt,
          })
          .from(Requests)
          .leftJoin(SharePages, eq(SharePages.id, Requests.sharePageId))
          .leftJoin(
            RequestReads,
            and(
              eq(RequestReads.requestId, Requests.id),
              eq(RequestReads.userId, readerId),
            ),
          )
          .where(filter)
          .orderBy(desc(Requests.createdAt), desc(Requests.id))
          .limit(limit)
          .offset(offset),
        db.select({ total: count() }).from(Requests).where(filter),
      ]);

      return { rows, total };
    },
    countUnread: async (userId: string, isSuperAdmin: boolean) => {
      const [{ total }] = await db
        .select({ total: count() })
        .from(Requests)
        .where(
          and(
            listFilter,
            ownedBy(userId, isSuperAdmin),
            notExists(
              db
                .select({ requestId: RequestReads.requestId })
                .from(RequestReads)
                .where(
                  and(
                    eq(RequestReads.requestId, Requests.id),
                    eq(RequestReads.userId, userId),
                  ),
                ),
            ),
          ),
        );

      return total;
    },
    // false when it was already read
    markRead: async (requestId: string, userId: string) => {
      const added = await db
        .insert(RequestReads)
        .values({ requestId, userId, orgId })
        .onConflictDoNothing()
        .returning({ requestId: RequestReads.requestId });

      return added.length > 0;
    },
    markUnread: async (requestId: string, userId: string) => {
      await db
        .delete(RequestReads)
        .where(
          and(
            eq(RequestReads.orgId, orgId),
            eq(RequestReads.requestId, requestId),
            eq(RequestReads.userId, userId),
          ),
        );
    },
    getById: async (id: string) => {
      const [row] = await db
        .select({
          id: Requests.id,
          name: Requests.name,
          email: Requests.email,
          company: Requests.company,
          note: Requests.note,
          type: Requests.type,
          reviewOutcome: Requests.reviewOutcome,
          createdAt: Requests.createdAt,
          sharePageTitle: SharePages.title,
          recipientId: Requests.recipientId,
        })
        .from(Requests)
        .leftJoin(SharePages, eq(SharePages.id, Requests.sharePageId))
        .where(and(baseFilter, eq(Requests.id, id)));

      return row;
    },
    getReviews: async (recipientId: string) =>
      await db
        .select({
          id: Requests.id,
          reviewOutcome: Requests.reviewOutcome,
          note: Requests.note,
          createdAt: Requests.createdAt,
        })
        .from(Requests)
        .where(
          and(
            baseFilter,
            eq(Requests.type, 'review'),
            eq(Requests.recipientId, recipientId),
          ),
        )
        .orderBy(desc(Requests.createdAt), desc(Requests.id)),
    getProfiles: async (requestIds: string[]) =>
      await db
        .select({
          id: RequestProfiles.id,
          requestId: RequestProfiles.requestId,
          title: RequestProfiles.title,
          decision: RequestProfiles.decision,
          profileId: Profiles.id,
          candidateId: Candidates.id,
          firstName: Candidates.firstName,
          lastName: Candidates.lastName,
        })
        .from(RequestProfiles)
        .leftJoin(Profiles, eq(Profiles.id, RequestProfiles.profileId))
        .leftJoin(Candidates, eq(Candidates.id, Profiles.candidateId))
        .where(
          and(
            eq(RequestProfiles.orgId, orgId),
            inArray(RequestProfiles.requestId, requestIds),
          ),
        )
        .orderBy(asc(RequestProfiles.title), asc(RequestProfiles.id)),
    getLatestSentDecisions: async (sharePageId: string, recipientId: string) => {
      const [review] = await db
        .select({ id: Requests.id })
        .from(Requests)
        .where(and(reviewFilter(sharePageId), eq(Requests.recipientId, recipientId)))
        .orderBy(desc(Requests.createdAt))
        .limit(1);

      if (!review) return undefined;

      return await db
        .select({
          profileId: RequestProfiles.profileId,
          decision: RequestProfiles.decision,
        })
        .from(RequestProfiles)
        .where(eq(RequestProfiles.requestId, review.id));
    },
    getLatestReviewDecisions: async (sharePageId: string) => {
      const latest = db
        .selectDistinctOn([Requests.recipientId], {
          id: Requests.id,
          recipientId: Requests.recipientId,
        })
        .from(Requests)
        .where(reviewFilter(sharePageId))
        .orderBy(Requests.recipientId, desc(Requests.createdAt))
        .as('latest');

      return await db
        .select({
          profileId: RequestProfiles.profileId,
          decision: RequestProfiles.decision,
          recipientId: SharePageRecipients.id,
          recipientName: SharePageRecipients.name,
        })
        .from(latest)
        .innerJoin(RequestProfiles, eq(RequestProfiles.requestId, latest.id))
        .innerJoin(SharePageRecipients, eq(SharePageRecipients.id, latest.recipientId))
        .orderBy(asc(SharePageRecipients.createdAt), asc(SharePageRecipients.id));
    },
    getLatestReviews: async (sharePageId: string) =>
      await db
        .selectDistinctOn([Requests.recipientId], {
          recipientId: Requests.recipientId,
          outcome: Requests.reviewOutcome,
          note: Requests.note,
          sentAt: Requests.createdAt,
        })
        .from(Requests)
        .where(reviewFilter(sharePageId))
        .orderBy(Requests.recipientId, desc(Requests.createdAt)),
    create: async ({
      profileIds,
      decisions,
      ...values
    }: {
      type: RequestType;
      name: string;
      email: string;
      company: string | null;
      note: string | null;
      sharePageId: string | null;
      recipientId: string | null;
      reviewOutcome?: ReviewOutcome;
      profileIds: string[];
      decisions?: Map<string, RecipientDecision>;
    }) =>
      await db.transaction(async (tx) => {
        const [request] = await tx
          .insert(Requests)
          .values({ ...values, orgId })
          .returning();

        // Drizzle refuses to insert an empty list (a request with no profile)
        if (profileIds.length > 0) {
          const profiles = await tx
            .select({ id: Profiles.id, title: Profiles.title })
            .from(Profiles)
            .where(
              and(eq(Profiles.organizationId, orgId), inArray(Profiles.id, profileIds)),
            );

          await tx.insert(RequestProfiles).values(
            profiles.map(({ id, title }) => ({
              requestId: request.id,
              profileId: id,
              orgId,
              title,
              decision: decisions?.get(id),
            })),
          );
        }

        return request;
      }),
  };
};

export const withRequestsRepo = <T>(
  orgId: string,
  fn: (repo: ReturnType<typeof createRequestsRepo>) => Promise<T>,
) => {
  const repo = createRequestsRepo(orgId);
  return fn(repo);
};
