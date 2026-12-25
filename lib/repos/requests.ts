import type { ReviewOutcome } from '@/lib/data/requests/requestTypes';
import { db } from '@/lib/db/client';
import { RequestProfiles, Requests } from '@/lib/db/schema';

export const createRequestsRepo = (orgId: string) => {
  return {
    create: async ({
      profileIds,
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
