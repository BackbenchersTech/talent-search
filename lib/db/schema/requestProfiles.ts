import { sql } from 'drizzle-orm';
import {
  check,
  foreignKey,
  index,
  pgTable,
  primaryKey,
  text,
  uuid,
} from 'drizzle-orm/pg-core';
import { Profiles } from './profiles';
import { Requests } from './requests';
import { recipientDecisionValues } from './sharePageDecisions';
import { sqlStringList } from './sqlStringList';

export const RequestProfiles = pgTable(
  'request_profiles',
  {
    requestId: uuid('request_id').notNull(),
    profileId: uuid('profile_id').notNull(),
    orgId: uuid('organization_id').notNull(),
    decision: text('decision', { enum: recipientDecisionValues }),
  },
  (table) => [
    check(
      'request_profiles_decision_check',
      sql`${table.decision} = ANY (ARRAY[${sqlStringList(recipientDecisionValues)}])`,
    ),
    primaryKey({
      name: 'request_profiles_request_id_profile_id_pk',
      columns: [table.requestId, table.profileId],
    }),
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
    }).onDelete('cascade'),
    index('idx_request_profiles_profile_id_organization_id').on(
      table.profileId,
      table.orgId,
    ),
  ],
).enableRLS();
