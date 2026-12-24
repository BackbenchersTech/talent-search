import { sql } from 'drizzle-orm';
import {
  check,
  foreignKey,
  index,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';
import { SharePageProfiles } from './sharePageProfiles';
import { SharePageRecipients } from './sharePageRecipients';
import { sqlStringList } from './sqlStringList';

export const recipientDecisionValues = ['shortlist', 'pass'] as const;

export const SharePageDecisions = pgTable(
  'share_page_decisions',
  {
    recipientId: uuid('recipient_id').notNull(),
    profileId: uuid('profile_id').notNull(),
    sharePageId: uuid('share_page_id').notNull(),
    orgId: uuid('organization_id').notNull(),
    decision: text('decision', { enum: recipientDecisionValues }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    primaryKey({
      name: 'share_page_decisions_recipient_id_profile_id_pk',
      columns: [table.recipientId, table.profileId],
    }),
    check(
      'share_page_decisions_decision_check',
      sql`${table.decision} = ANY (ARRAY[${sqlStringList(recipientDecisionValues)}])`,
    ),
    // Includes the page and the org, so a decision is always on the recipient's own page.
    foreignKey({
      name: 'share_page_decisions_recipient_fk',
      columns: [table.recipientId, table.sharePageId, table.orgId],
      foreignColumns: [
        SharePageRecipients.id,
        SharePageRecipients.sharePageId,
        SharePageRecipients.orgId,
      ],
    }).onDelete('cascade'),
    // Points at the page's profile row, so a decision goes when the profile leaves the
    // page.
    foreignKey({
      name: 'share_page_decisions_page_profile_fk',
      columns: [table.sharePageId, table.profileId],
      foreignColumns: [SharePageProfiles.sharePageId, SharePageProfiles.profileId],
    }).onDelete('cascade'),
    index('idx_share_page_decisions_share_page_id_profile_id').on(
      table.sharePageId,
      table.profileId,
    ),
  ],
).enableRLS();
