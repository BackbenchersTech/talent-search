import type { WorkAuthorization } from '@/lib/data/candidates/candidateTypes';
import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  date,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { Organizations } from './organizations';
import { sqlStringList } from './sqlStringList';

const statusValues = ['ACTIVE', 'INACTIVE'] as const;

export const candidateEmailUniqueIndex = 'candidates_organization_id_lower_email_unique';

export const Candidates = pgTable(
  'candidates',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    firstName: text('first_name').notNull(),
    lastName: text('last_name').notNull(),
    profileImageUrl: text('profile_image_url'),
    city: text('city'),
    state: text('state'),
    country: text('country'),
    availableFrom: date('available_from'),
    openToRelocation: boolean('open_to_relocation'),
    status: text('status', { enum: statusValues }).notNull().default('ACTIVE'),
    email: text('email').notNull(),
    phone: text('phone'),
    payRateMin: integer('pay_rate_min'),
    payRateMax: integer('pay_rate_max'),
    payPercentage: integer('pay_percentage'),
    payCurrency: text('pay_currency').default('USD'),
    workAuthorization: text('work_authorization').$type<WorkAuthorization>(),
    organizationId: uuid('organization_id')
      .references(() => Organizations.id, {
        onDelete: 'cascade',
      })
      .notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    check(
      'candidates_status_check',
      sql`${table.status} = ANY (ARRAY[${sqlStringList(statusValues)}])`,
    ),
    check(
      'candidates_pay_percentage_check',
      sql`${table.payPercentage} BETWEEN 1 AND 100`,
    ),
    check(
      'candidates_pay_basis_check',
      sql`${table.payPercentage} IS NULL OR (${table.payRateMin} IS NULL AND ${table.payRateMax} IS NULL)`,
    ),
    unique('candidates_id_organization_id_unique').on(table.id, table.organizationId),
    uniqueIndex(candidateEmailUniqueIndex).on(
      table.organizationId,
      sql`lower(${table.email})`,
    ),
    // indexes
    index('idx_candidates_organization_id').on(table.organizationId),
    index('idx_candidates_org_id_id').on(table.organizationId, table.id),
  ],
).enableRLS();
