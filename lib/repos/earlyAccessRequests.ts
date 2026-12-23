import { db } from '@/lib/db/client';
import { EarlyAccessRequests } from '@/lib/db/schema';

export const createEarlyAccessRequest = async (
  values: Omit<typeof EarlyAccessRequests.$inferInsert, 'id' | 'createdAt'>,
) => {
  await db.insert(EarlyAccessRequests).values(values);
};
