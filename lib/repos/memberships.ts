import { db } from '@/lib/db/client';
import { Memberships, Users, type MembershipRole } from '@/lib/db/schema';
import { and, eq } from 'drizzle-orm';

const createMembershipsRepo = (orgId: string) => {
  const baseFilter = eq(Memberships.orgId, orgId);

  return {
    upsert: async (userId: string, role: MembershipRole) => {
      await db
        .insert(Memberships)
        .values({ userId, orgId, role })
        .onConflictDoUpdate({
          target: [Memberships.userId, Memberships.orgId],
          set: { role },
        });
    },
    isMember: async (clerkUserId: string) => {
      const [membership] = await db
        .select({ userId: Memberships.userId })
        .from(Memberships)
        .innerJoin(Users, eq(Memberships.userId, Users.id))
        .where(and(baseFilter, eq(Users.clerkUserId, clerkUserId)))
        .limit(1);

      return Boolean(membership);
    },
    listWithUsers: async () =>
      await db
        .select({ userId: Memberships.userId, name: Users.name, email: Users.email })
        .from(Memberships)
        .innerJoin(Users, eq(Memberships.userId, Users.id))
        .where(baseFilter),
    isSuperAdmin: async (userId: string) => {
      const [membership] = await db
        .select({ role: Memberships.role })
        .from(Memberships)
        .where(and(baseFilter, eq(Memberships.userId, userId)))
        .limit(1);

      return membership?.role === 'super_admin';
    },
    listSuperAdmins: async () =>
      await db
        .select({ name: Users.name, email: Users.email })
        .from(Memberships)
        .innerJoin(Users, eq(Memberships.userId, Users.id))
        .where(and(baseFilter, eq(Memberships.role, 'super_admin'))),
    remove: async (userId: string) => {
      await db.delete(Memberships).where(and(baseFilter, eq(Memberships.userId, userId)));
    },
  };
};

export const withMembershipsRepo = <T>(
  orgId: string,
  fn: (repo: ReturnType<typeof createMembershipsRepo>) => Promise<T>,
) => {
  const repo = createMembershipsRepo(orgId);
  return fn(repo);
};
