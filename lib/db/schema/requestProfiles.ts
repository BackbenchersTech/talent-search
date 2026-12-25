import { sql } from 'drizzle-orm';
import {
  check,
  foreignKey,
  index,
  pgTable,
  text,
  unique,
  uuid,
} from 'drizzle-orm/pg-core';
import { Profiles } from './profiles';
import { Requests } from './requests';
import { recipientDecisionValues } from './sharePageDecisions';
import { sqlStringList } from './sqlStringList';

export const RequestProfiles = pgTable(
  'request_profiles',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    requestId: uuid('request_id').notNull(),
    profileId: uuid('profile_id'),
    orgId: uuid('organization_id').notNull(),
    title: text('title').notNull(),
    decision: text('decision', { enum: recipientDecisionValues }),
  },
  (table) => [
    check(
      'request_profiles_decision_check',
      sql`${table.decision} = ANY (ARRAY[${sqlStringList(recipientDecisionValues)}])`,
    ),
    unique('request_profiles_request_id_profile_id_unique').on(
      table.requestId,
      table.profileId,
    ),
    // Both foreign keys include the org, so a request can only list profiles from
    // the agency it was sent to.
    foreignKey({
      name: 'request_profiles_request_fk',
      columns: [table.requestId, table.orgId],
      foreignColumns: [Requests.id, Requests.orgId],
    }).onDelete('cascade'),
    foreignKey({
      name: 'request_profiles_profile_fk',
      columns: [table.profileId, table.orgId],
      foreignColumns: [Profiles.id, Profiles.organizationId],
      // The database has `ON DELETE SET NULL (profile_id)`, hand edited because Drizzle
      // can't express it. Plain SET NULL also clears organization_id, so deletes would fail.
    }).onDelete('set null'),
    index('idx_request_profiles_profile_id_organization_id').on(
      table.profileId,
      table.orgId,
    ),
  ],
).enableRLS();
