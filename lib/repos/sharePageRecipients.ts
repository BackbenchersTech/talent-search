import { POSTGRES_ERROR_CODE } from '@/lib/constants/postgres';
import { generateRecipientToken } from '@/lib/data/sharePages/recipientToken';
import { db } from '@/lib/db/client';
import { SharePageRecipients, recipientEmailUniqueConstraint } from '@/lib/db/schema';
import { and, asc, desc, eq, notInArray, sql } from 'drizzle-orm';

const isEmailTaken = (error: unknown) => {
  const { code, constraint_name } = ((error as { cause?: unknown })?.cause ?? error) as {
    code?: string;
    constraint_name?: string;
  };

  return (
    code === POSTGRES_ERROR_CODE.UNIQUE_VIOLATION &&
    constraint_name === recipientEmailUniqueConstraint
  );
};

export const createSharePageRecipientsRepo = (orgId: string) => {
  const pageFilter = (sharePageId: string) =>
    and(
      eq(SharePageRecipients.orgId, orgId),
      eq(SharePageRecipients.sharePageId, sharePageId),
    );

  return {
    getAllByPageId: async (sharePageId: string) =>
      await db
        .select()
        .from(SharePageRecipients)
        .where(pageFilter(sharePageId))
        .orderBy(asc(SharePageRecipients.createdAt), asc(SharePageRecipients.id)),
    getByToken: async (sharePageId: string, token: string) => {
      const [recipient] = await db
        .select()
        .from(SharePageRecipients)
        .where(and(pageFilter(sharePageId), eq(SharePageRecipients.token, token)));

      return recipient;
    },
    markOpened: async (id: string) => {
      await db
        .update(SharePageRecipients)
        .set({
          firstOpenedAt: sql`coalesce(${SharePageRecipients.firstOpenedAt}, now())`,
          lastOpenedAt: sql`now()`,
        })
        .where(and(eq(SharePageRecipients.orgId, orgId), eq(SharePageRecipients.id, id)));
    },
    // People the agency sent other pages to, each with the name from their newest row.
    // Anyone already on this page is left out, since it can't take them twice.
    getEarlierRecipients: async (sharePageId: string) =>
      await db
        .selectDistinctOn([SharePageRecipients.email], {
          name: SharePageRecipients.name,
          email: SharePageRecipients.email,
        })
        .from(SharePageRecipients)
        .where(
          and(
            eq(SharePageRecipients.orgId, orgId),
            notInArray(
              SharePageRecipients.email,
              db
                .select({ email: SharePageRecipients.email })
                .from(SharePageRecipients)
                .where(pageFilter(sharePageId)),
            ),
          ),
        )
        .orderBy(asc(SharePageRecipients.email), desc(SharePageRecipients.createdAt)),
    // The email is stored lower-cased (a check in the database enforces it), so the
    // same person can't be on a page twice. The page has to belong to the agency: the
    // foreign key refuses it otherwise, and the caller checks first.
    create: async ({
      userId,
      sharePageId,
      email,
      ...values
    }: {
      userId: string;
      sharePageId: string;
      name: string;
      email: string;
    }) => {
      try {
        const [recipient] = await db
          .insert(SharePageRecipients)
          .values({
            ...values,
            orgId,
            sharePageId,
            email: email.toLowerCase(),
            token: generateRecipientToken(),
            createdBy: userId,
          })
          .returning();

        return { recipient };
      } catch (error) {
        if (isEmailTaken(error)) {
          return { error: 'email_taken' } as const;
        }

        throw error;
      }
    },
    remove: async (sharePageId: string, id: string) => {
      await db
        .delete(SharePageRecipients)
        .where(and(pageFilter(sharePageId), eq(SharePageRecipients.id, id)));
    },
  };
};

export const withSharePageRecipientsRepo = <T>(
  orgId: string,
  fn: (repo: ReturnType<typeof createSharePageRecipientsRepo>) => Promise<T>,
) => {
  const repo = createSharePageRecipientsRepo(orgId);
  return fn(repo);
};
