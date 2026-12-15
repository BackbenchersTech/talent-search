import { db } from '@/lib/db/client';
import { RequestProfiles, Requests } from '@/lib/db/schema';
import { and, count, eq, gt, sql } from 'drizzle-orm';

export const createRequestsRepo = (orgId: string) => {
  const baseFilter = eq(Requests.orgId, orgId);

  return {
    countFromLastHour: async () => {
      const [{ total }] = await db
        .select({ total: count() })
        .from(Requests)
        .where(and(baseFilter, gt(Requests.createdAt, sql`now() - interval '1 hour'`)));

      return total;
    },
    create: async ({
      profileIds,
      ...values
    }: {
      name: string;
      email: string;
      company: string | null;
      note: string | null;
      sharePageId: string | null;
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
