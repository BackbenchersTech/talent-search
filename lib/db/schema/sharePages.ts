import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  index,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core';
import { Organizations } from './organizations';
import { sqlStringList } from './sqlStringList';
import { Users } from './users';

export const shareAccessValues = ['open', 'passcode'] as const;
export const sharePageStatusValues = ['draft', 'published'] as const;

export const SharePages = pgTable(
  'share_pages',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    orgId: uuid('organization_id')
      .notNull()
      .references(() => Organizations.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    slug: text('slug').notNull(),
    showCandidateNames: boolean('show_candidate_names').notNull().default(false),
    access: text('access', { enum: shareAccessValues }).notNull().default('open'),
    passcode: text('passcode'),
    status: text('status', { enum: sharePageStatusValues }).notNull().default('draft'),
    createdBy: uuid('created_by').references(() => Users.id, { onDelete: 'set null' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    check(
      'share_pages_access_check',
      sql`${table.access} = ANY (ARRAY[${sqlStringList(shareAccessValues)}])`,
    ),
    check(
      'share_pages_status_check',
      sql`${table.status} = ANY (ARRAY[${sqlStringList(sharePageStatusValues)}])`,
    ),
    check(
      'share_pages_passcode_check',
      sql`${table.access} <> 'passcode' OR ${table.passcode} IS NOT NULL`,
    ),
    check(
      'share_pages_slug_check',
      sql`${table.slug} ~ '^[a-z0-9]+(-[a-z0-9]+)*$' AND char_length(${table.slug}) BETWEEN 3 AND 60`,
    ),
    unique('share_pages_id_organization_id_unique').on(table.id, table.orgId),
    unique('share_pages_organization_id_slug_unique').on(table.orgId, table.slug),
    index('idx_share_pages_organization_id_updated_at').on(table.orgId, table.updatedAt),
  ],
).enableRLS();
