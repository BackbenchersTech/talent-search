import type { RequestType, ReviewOutcome } from '@/lib/data/requests/requestTypes';
import type { RecipientDecision } from '@/lib/data/sharePages/sharePageTypes';
import { db } from '@/lib/db/client';
import {
  Candidates,
  Profiles,
  RequestProfiles,
  Requests,
  SharePageRecipients,
  SharePages,
} from '@/lib/db/schema';
import { and, asc, count, desc, eq, inArray, isNotNull } from 'drizzle-orm';

export const createRequestsRepo = (orgId: string) => {
  const baseFilter = eq(Requests.orgId, orgId);
  const reviewFilter = (sharePageId: string) =>
    and(
      baseFilter,
      eq(Requests.sharePageId, sharePageId),
      isNotNull(Requests.recipientId),
      isNotNull(Requests.reviewOutcome),
    );

  return {
    getPaginated: async ({ limit, offset }: { limit: number; offset: number }) => {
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
          })
          .from(Requests)
          .leftJoin(SharePages, eq(SharePages.id, Requests.sharePageId))
          .where(baseFilter)
          .orderBy(desc(Requests.createdAt), desc(Requests.id))
          .limit(limit)
          .offset(offset),
        db.select({ total: count() }).from(Requests).where(baseFilter),
      ]);

      return { rows, total };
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
        })
        .from(Requests)
        .leftJoin(SharePages, eq(SharePages.id, Requests.sharePageId))
        .where(and(baseFilter, eq(Requests.id, id)));

      return row;
    },
    getProfiles: async (requestId: string) =>
      await db
        .select({
          id: RequestProfiles.id,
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
          and(eq(RequestProfiles.orgId, orgId), eq(RequestProfiles.requestId, requestId)),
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
