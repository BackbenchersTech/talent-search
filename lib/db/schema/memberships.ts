import { sql } from 'drizzle-orm';
import {
  check,
  index,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';
import { Organizations } from './organizations';
import { sqlStringList } from './sqlStringList';
import { Users } from './users';

export const membershipRoleValues = ['super_admin', 'sdr'] as const;
export type MembershipRole = (typeof membershipRoleValues)[number];

export const Memberships = pgTable(
  'memberships',
  {
    userId: uuid('user_id')
      .notNull()
      .references(() => Users.id, { onDelete: 'cascade' }),
    orgId: uuid('organization_id')
      .notNull()
      .references(() => Organizations.id, { onDelete: 'cascade' }),
    role: text('role', { enum: membershipRoleValues }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.orgId] }),
    check(
      'memberships_role_check',
      sql`${table.role} = ANY (ARRAY[${sqlStringList(membershipRoleValues)}])`,
    ),
    index('idx_memberships_user_id').on(table.userId),
    index('idx_memberships_org_id').on(table.orgId),
  ],
).enableRLS();
