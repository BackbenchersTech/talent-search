import { db } from '@/lib/db/client';
import { CandidateSdrs, Users } from '@/lib/db/schema';
import { and, eq, inArray } from 'drizzle-orm';

const createCandidateSdrsRepo = (orgId: string) => {
  const baseFilter = eq(CandidateSdrs.orgId, orgId);
  const candidateFilter = (candidateId: string) =>
    and(baseFilter, eq(CandidateSdrs.candidateId, candidateId));

  return {
    getUserId: async (candidateId: string) => {
      const [sdr] = await db
        .select({ userId: CandidateSdrs.userId })
        .from(CandidateSdrs)
        .where(candidateFilter(candidateId))
        .limit(1);

      return sdr?.userId ?? null;
    },
    getWithUsersByCandidateIds: async (candidateIds: string[]) =>
      candidateIds.length
        ? await db
            .select({
              candidateId: CandidateSdrs.candidateId,
              name: Users.name,
              email: Users.email,
            })
            .from(CandidateSdrs)
            .innerJoin(Users, eq(CandidateSdrs.userId, Users.id))
            .where(and(baseFilter, inArray(CandidateSdrs.candidateId, candidateIds)))
        : [],
    set: async (candidateId: string, userId: string) => {
      await db
        .insert(CandidateSdrs)
        .values({ candidateId, userId, orgId })
        .onConflictDoUpdate({
          target: CandidateSdrs.candidateId,
          set: { userId },
          setWhere: baseFilter,
        });
    },
    remove: async (candidateId: string) => {
      await db.delete(CandidateSdrs).where(candidateFilter(candidateId));
    },
  };
};

export const withCandidateSdrsRepo = <T>(
  orgId: string,
  fn: (repo: ReturnType<typeof createCandidateSdrsRepo>) => Promise<T>,
) => {
  const repo = createCandidateSdrsRepo(orgId);
  return fn(repo);
};
