import type { ReviewOutcome } from '@/lib/data/requests/requestTypes';
import type { RecipientDecision } from '@/lib/data/sharePages/sharePageTypes';
import { db } from '@/lib/db/client';
import { RequestProfiles, Requests } from '@/lib/db/schema';
import { and, desc, eq, isNotNull } from 'drizzle-orm';

export const createRequestsRepo = (orgId: string) => {
  const baseFilter = eq(Requests.orgId, orgId);

  return {
    getLatestReviews: async (sharePageId: string) =>
      await db
        .selectDistinctOn([Requests.recipientId], {
          recipientId: Requests.recipientId,
          outcome: Requests.reviewOutcome,
          note: Requests.note,
          sentAt: Requests.createdAt,
        })
        .from(Requests)
        .where(
          and(
            baseFilter,
            eq(Requests.sharePageId, sharePageId),
            isNotNull(Requests.recipientId),
            isNotNull(Requests.reviewOutcome),
          ),
        )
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
