import { withRequestsRepo } from '@/lib/repos/requests';
import { mapInboxRequestRow } from './requestTransforms';
import type { InboxPage } from './requestTypes';

export const getInboxPage = async (
  orgId: string,
  { page, pageSize }: { page: number; pageSize: number },
): Promise<InboxPage> => {
  const { rows, total } = await withRequestsRepo(orgId, (repo) =>
    repo.getPaginated({ limit: pageSize, offset: (page - 1) * pageSize }),
  );

  return {
    rows: rows.map(mapInboxRequestRow),
    total,
    page,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
};
