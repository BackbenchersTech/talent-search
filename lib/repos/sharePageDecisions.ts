import { POSTGRES_ERROR_CODE } from '@/lib/constants/postgres';
import type { RecipientDecision } from '@/lib/data/sharePages/sharePageTypes';
import { db } from '@/lib/db/client';
import { SharePageDecisions } from '@/lib/db/schema';
import { and, eq } from 'drizzle-orm';

const isForeignKeyViolation = (error: unknown) => {
  const { code } = ((error as { cause?: unknown })?.cause ?? error) as { code?: string };

  return code === POSTGRES_ERROR_CODE.FOREIGN_KEY_VIOLATION;
};

type DecisionKey = { recipientId: string; profileId: string };

export const createSharePageDecisionsRepo = (orgId: string) => ({
  // The foreign keys refuse a profile that isn't on the page and a recipient who has
  // been removed.
  save: async ({
    sharePageId,
    decision,
    ...key
  }: DecisionKey & { sharePageId: string; decision: RecipientDecision }) => {
    try {
      await db
        .insert(SharePageDecisions)
        .values({ ...key, sharePageId, orgId, decision })
        .onConflictDoUpdate({
          target: [SharePageDecisions.recipientId, SharePageDecisions.profileId],
          set: { decision },
          setWhere: eq(SharePageDecisions.orgId, orgId),
        });

      return {};
    } catch (error) {
      if (isForeignKeyViolation(error)) {
        return { error: 'unavailable' } as const;
      }

      throw error;
    }
  },
  remove: async ({ recipientId, profileId }: DecisionKey) => {
    await db
      .delete(SharePageDecisions)
      .where(
        and(
          eq(SharePageDecisions.orgId, orgId),
          eq(SharePageDecisions.recipientId, recipientId),
          eq(SharePageDecisions.profileId, profileId),
        ),
      );
  },
});

export const withSharePageDecisionsRepo = <T>(
  orgId: string,
  fn: (repo: ReturnType<typeof createSharePageDecisionsRepo>) => Promise<T>,
) => {
  const repo = createSharePageDecisionsRepo(orgId);
  return fn(repo);
};
