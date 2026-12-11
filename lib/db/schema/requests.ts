import { index, pgTable, text, timestamp, unique, uuid } from 'drizzle-orm/pg-core';
import { Organizations } from './organizations';

export const Requests = pgTable(
  'requests',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    orgId: uuid('organization_id')
      .notNull()
      .references(() => Organizations.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    email: text('email').notNull(),
    company: text('company'),
    note: text('note'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    unique('requests_id_organization_id_unique').on(table.id, table.orgId),
    index('idx_requests_organization_id_created_at').on(table.orgId, table.createdAt),
  ],
).enableRLS();
