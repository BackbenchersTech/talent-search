import type { ReviewOutcome } from '@/lib/data/requests/requestTypes';
import type { RecipientDecision } from '@/lib/data/sharePages/sharePageTypes';
import { db } from '@/lib/db/client';
import { RequestProfiles, Requests, SharePageRecipients } from '@/lib/db/schema';
import { and, asc, desc, eq, isNotNull } from 'drizzle-orm';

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
          await tx.insert(RequestProfiles).values(
            profileIds.map((profileId) => ({
              requestId: request.id,
              profileId,
              orgId,
              decision: decisions?.get(profileId),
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
