import { POSTGRES_ERROR_CODE } from '@/lib/constants/postgres';
import type { RecipientDecision } from '@/lib/data/sharePages/sharePageTypes';
import { db } from '@/lib/db/client';
import { SharePageDecisions, SharePageRecipients } from '@/lib/db/schema';
import { and, asc, eq } from 'drizzle-orm';

const isForeignKeyViolation = (error: unknown) => {
  const { code } = ((error as { cause?: unknown })?.cause ?? error) as { code?: string };

  return code === POSTGRES_ERROR_CODE.FOREIGN_KEY_VIOLATION;
};

type DecisionKey = { recipientId: string; profileId: string };

export const createSharePageDecisionsRepo = (orgId: string) => {
  const baseFilter = eq(SharePageDecisions.orgId, orgId);
  const recipientFilter = (recipientId: string) =>
    and(baseFilter, eq(SharePageDecisions.recipientId, recipientId));

  return {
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
            setWhere: baseFilter,
          });

        return {};
      } catch (error) {
        if (isForeignKeyViolation(error)) {
          return { error: 'unavailable' } as const;
        }

        throw error;
      }
    },
    getAllByRecipientId: async (recipientId: string) =>
      await db
        .select({
          profileId: SharePageDecisions.profileId,
          decision: SharePageDecisions.decision,
        })
        .from(SharePageDecisions)
        .where(recipientFilter(recipientId)),
    getAllByPageId: async (sharePageId: string) =>
      await db
        .select({
          profileId: SharePageDecisions.profileId,
          decision: SharePageDecisions.decision,
          recipientId: SharePageRecipients.id,
          recipientName: SharePageRecipients.name,
        })
        .from(SharePageDecisions)
        .innerJoin(
          SharePageRecipients,
          eq(SharePageDecisions.recipientId, SharePageRecipients.id),
        )
        .where(and(baseFilter, eq(SharePageDecisions.sharePageId, sharePageId)))
        .orderBy(asc(SharePageRecipients.createdAt), asc(SharePageRecipients.id)),
    remove: async ({ recipientId, profileId }: DecisionKey) => {
      await db
        .delete(SharePageDecisions)
        .where(
          and(recipientFilter(recipientId), eq(SharePageDecisions.profileId, profileId)),
        );
    },
  };
};

export const withSharePageDecisionsRepo = <T>(
  orgId: string,
  fn: (repo: ReturnType<typeof createSharePageDecisionsRepo>) => Promise<T>,
) => {
  const repo = createSharePageDecisionsRepo(orgId);
  return fn(repo);
};
