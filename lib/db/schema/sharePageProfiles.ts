import {
  foreignKey,
  index,
  pgTable,
  primaryKey,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';
import { Profiles } from './profiles';
import { SharePages } from './sharePages';

export const SharePageProfiles = pgTable(
  'share_page_profiles',
  {
    sharePageId: uuid('share_page_id').notNull(),
    profileId: uuid('profile_id').notNull(),
    orgId: uuid('organization_id').notNull(),
    addedAt: timestamp('added_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    primaryKey({
      name: 'share_page_profiles_share_page_id_profile_id_pk',
      columns: [table.sharePageId, table.profileId],
    }),
    // Both foreign keys include the org, so a page can only list profiles from its own
    // agency.
    foreignKey({
      name: 'share_page_profiles_share_page_fk',
      columns: [table.sharePageId, table.orgId],
      foreignColumns: [SharePages.id, SharePages.orgId],
    }).onDelete('cascade'),
    foreignKey({
      name: 'share_page_profiles_profile_fk',
      columns: [table.profileId, table.orgId],
      foreignColumns: [Profiles.id, Profiles.organizationId],
    }).onDelete('cascade'),
    index('idx_share_page_profiles_profile_id_organization_id').on(
      table.profileId,
      table.orgId,
    ),
  ],
).enableRLS();
