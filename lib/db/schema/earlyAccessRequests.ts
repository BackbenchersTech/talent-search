import { pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';

export const EarlyAccessRequests = pgTable('early_access_requests', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull(),
  company: text('company').notNull(),
  consultantCount: text('consultant_count').notNull(),
  audience: text('audience').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}).enableRLS();
