import { sql } from 'drizzle-orm';
import {
  check,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core';
import { Candidates } from './candidates';
import { Organizations } from './organizations';
import { sqlStringList } from './sqlStringList';

const statusValues = ['DRAFT', 'PUBLISHED', 'ARCHIVED'] as const;

export const Profiles = pgTable(
  'profiles',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    candidateId: uuid('candidate_id')
      .notNull()
      .references(() => Candidates.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    status: text('status', { enum: statusValues }).notNull().default('DRAFT'),
    billRateMin: integer('bill_rate_min'),
    billRateMax: integer('bill_rate_max'),
    bio: text('bio'),
    skills: text('skills')
      .array()
      .notNull()
      .default(sql`'{}'`),
    organizationId: uuid('organization_id').references(() => Organizations.id, {
      onDelete: 'cascade',
    }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    check(
      'profiles_status_check',
      sql`${table.status} = ANY (ARRAY[${sqlStringList(statusValues)}])`,
    ),
    unique('profiles_id_organization_id_unique').on(table.id, table.organizationId),
    // Indexes
    index('profiles_candidate_id_idx').on(table.candidateId),
    index('idx_profiles_organization_id').on(table.organizationId),
    index('idx_profiles_org_id_id').on(table.organizationId, table.id),
  ],
).enableRLS();
