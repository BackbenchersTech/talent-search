import { sql } from 'drizzle-orm';
import {
  check,
  foreignKey,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core';
import { SharePages } from './sharePages';
import { Users } from './users';

export const recipientEmailUniqueConstraint =
  'share_page_recipients_share_page_id_email_unique';

export const SharePageRecipients = pgTable(
  'share_page_recipients',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    orgId: uuid('organization_id').notNull(),
    sharePageId: uuid('share_page_id').notNull(),
    name: text('name').notNull(),
    email: text('email').notNull(),
    token: text('token').notNull(),
    firstOpenedAt: timestamp('first_opened_at', { withTimezone: true }),
    lastOpenedAt: timestamp('last_opened_at', { withTimezone: true }),
    createdBy: uuid('created_by').references(() => Users.id, { onDelete: 'set null' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    check(
      'share_page_recipients_email_check',
      sql`${table.email} = lower(${table.email})`,
    ),
    // The foreign key includes the org, so a page can only have recipients from its own
    // agency.
    foreignKey({
      name: 'share_page_recipients_share_page_fk',
      columns: [table.sharePageId, table.orgId],
      foreignColumns: [SharePages.id, SharePages.orgId],
    }).onDelete('cascade'),
    unique('share_page_recipients_id_organization_id_unique').on(table.id, table.orgId),
    unique('share_page_recipients_id_share_page_id_organization_id_unique').on(
      table.id,
      table.sharePageId,
      table.orgId,
    ),
    unique(recipientEmailUniqueConstraint).on(table.sharePageId, table.email),
    unique('share_page_recipients_token_unique').on(table.token),
  ],
).enableRLS();
