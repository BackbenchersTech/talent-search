import {
  foreignKey,
  index,
  pgTable,
  primaryKey,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core';
import { Candidates } from './candidates';
import { Memberships } from './memberships';

export const CandidateSdrs = pgTable(
  'candidate_sdrs',
  {
    candidateId: uuid('candidate_id').notNull(),
    userId: uuid('user_id').notNull(),
    orgId: uuid('organization_id').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    primaryKey({
      name: 'candidate_sdrs_candidate_id_user_id_pk',
      columns: [table.candidateId, table.userId],
    }),
    // One SDR per candidate for now; the primary key already allows several.
    unique('candidate_sdrs_candidate_id_unique').on(table.candidateId),
    // Both foreign keys include the org, so the candidate and the SDR must belong to
    // the same one.
    foreignKey({
      name: 'candidate_sdrs_candidate_fk',
      columns: [table.candidateId, table.orgId],
      foreignColumns: [Candidates.id, Candidates.organizationId],
    }).onDelete('cascade'),
    foreignKey({
      name: 'candidate_sdrs_membership_fk',
      columns: [table.userId, table.orgId],
      foreignColumns: [Memberships.userId, Memberships.orgId],
    }).onDelete('cascade'),
    index('idx_candidate_sdrs_user_id_organization_id').on(table.userId, table.orgId),
  ],
).enableRLS();
