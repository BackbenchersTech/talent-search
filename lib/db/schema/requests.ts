import { sql } from 'drizzle-orm';
import {
  check,
  index,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core';
import { Organizations } from './organizations';
import { SharePageRecipients } from './sharePageRecipients';
import { SharePages } from './sharePages';
import { sqlStringList } from './sqlStringList';

export const reviewOutcomeValues = [
  'shortlist',
  'shortlist_and_more',
  'more_candidates',
] as const;

export const requestTypeValues = ['interview_request', 'contact_us', 'review'] as const;

export const Requests = pgTable(
  'requests',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    orgId: uuid('organization_id')
      .notNull()
      .references(() => Organizations.id, { onDelete: 'cascade' }),
    type: text('type', { enum: requestTypeValues }).notNull(),
    name: text('name').notNull(),
    email: text('email').notNull(),
    company: text('company'),
    note: text('note'),
    sharePageId: uuid('share_page_id').references(() => SharePages.id, {
      onDelete: 'set null',
    }),
    recipientId: uuid('recipient_id').references(() => SharePageRecipients.id, {
      onDelete: 'set null',
    }),
    reviewOutcome: text('review_outcome', { enum: reviewOutcomeValues }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    check(
      'requests_type_check',
      sql`${table.type} = ANY (ARRAY[${sqlStringList(requestTypeValues)}])`,
    ),
    check(
      'requests_review_outcome_check',
      sql`${table.reviewOutcome} = ANY (ARRAY[${sqlStringList(reviewOutcomeValues)}])`,
    ),
    unique('requests_id_organization_id_unique').on(table.id, table.orgId),
    index('idx_requests_organization_id_created_at').on(table.orgId, table.createdAt),
  ],
).enableRLS();
