import { withRequestsRepo } from '@/lib/repos/requests';
import {
  decodeRequestId,
  mapInboxRequestRow,
  mapRequestDetailsRow,
} from './requestTransforms';
import type { InboxPage, RequestDetails } from './requestTypes';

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

export const getRequestDetails = async (
  orgId: string,
  requestUrlId: string,
): Promise<RequestDetails | null> => {
  const id = decodeRequestId(requestUrlId);
  if (!id) return null;

  const [row, profiles] = await withRequestsRepo(orgId, (repo) =>
    Promise.all([repo.getById(id), repo.getProfiles(id)]),
  );

  return row ? mapRequestDetailsRow(row, profiles) : null;
};
