import {
  foreignKey,
  index,
  pgTable,
  primaryKey,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';
import { Memberships } from './memberships';
import { Requests } from './requests';

// A row means that member has read the request; no row means unread.
export const RequestReads = pgTable(
  'request_reads',
  {
    requestId: uuid('request_id').notNull(),
    userId: uuid('user_id').notNull(),
    orgId: uuid('organization_id').notNull(),
    readAt: timestamp('read_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    primaryKey({
      name: 'request_reads_request_id_user_id_pk',
      columns: [table.requestId, table.userId],
    }),
    foreignKey({
      name: 'request_reads_request_fk',
      columns: [table.requestId, table.orgId],
      foreignColumns: [Requests.id, Requests.orgId],
    }).onDelete('cascade'),
    foreignKey({
      name: 'request_reads_membership_fk',
      columns: [table.userId, table.orgId],
      foreignColumns: [Memberships.userId, Memberships.orgId],
    }).onDelete('cascade'),
    index('idx_request_reads_user_id_organization_id').on(table.userId, table.orgId),
  ],
).enableRLS();
