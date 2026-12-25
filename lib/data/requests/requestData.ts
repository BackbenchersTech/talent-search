import { withMembershipsRepo } from '@/lib/repos/memberships';
import { withRequestsRepo } from '@/lib/repos/requests';
import {
  decodeRequestId,
  mapInboxRequestRow,
  mapRequestDetailsRow,
} from './requestTransforms';
import {
  type InboxPage,
  type RequestDetails,
  InboxView,
  RequestType,
} from './requestTypes';

const getOwner = async (orgId: string, userId: string) => ({
  userId,
  isSuperAdmin: await withMembershipsRepo(orgId, (repo) => repo.isSuperAdmin(userId)),
});

export const getUnreadCount = async (orgId: string, userId: string): Promise<number> => {
  const { isSuperAdmin } = await getOwner(orgId, userId);

  return withRequestsRepo(orgId, (repo) => repo.countUnread(userId, isSuperAdmin));
};

export const getInboxPage = async (
  orgId: string,
  {
    page,
    pageSize,
    view,
    userId,
  }: { page: number; pageSize: number; view: InboxView; userId: string },
): Promise<InboxPage> => {
  const owner = view === InboxView.MINE ? await getOwner(orgId, userId) : undefined;

  const { rows, total } = await withRequestsRepo(orgId, (repo) =>
    repo.getPaginated({
      limit: pageSize,
      offset: (page - 1) * pageSize,
      readerId: userId,
      owner,
    }),
  );

  return {
    rows: rows.map(({ readAt, ...row }) => ({
      ...mapInboxRequestRow(row),
      isUnread: !readAt,
    })),
    total,
    page,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
};

export const markRequestAsRead = async (
  orgId: string,
  requestUrlId: string,
  userId: string,
): Promise<boolean> => {
  const id = decodeRequestId(requestUrlId);
  if (!id) return false;

  return withRequestsRepo(orgId, (repo) => repo.markRead(id, userId));
};

export const markRequestAsUnread = async (
  orgId: string,
  requestUrlId: string,
  userId: string,
): Promise<void> => {
  const id = decodeRequestId(requestUrlId);
  if (!id) return;

  await withRequestsRepo(orgId, (repo) => repo.markUnread(id, userId));
};

// Reviews are one entry per recipient, so an older review's link shows the latest one,
// with the older ones under it.
export const getRequestDetails = async (
  orgId: string,
  requestUrlId: string,
): Promise<RequestDetails | null> => {
  const id = decodeRequestId(requestUrlId);
  if (!id) return null;

  return withRequestsRepo(orgId, async (repo) => {
    const requested = await repo.getById(id);
    if (!requested) return null;

    const reviews =
      requested.type === RequestType.REVIEW && requested.recipientId
        ? await repo.getReviews(requested.recipientId)
        : [];
    const [latest, ...previous] = reviews;

    const shown = latest && latest.id !== id ? await repo.getById(latest.id) : requested;
    const profiles = await repo.getProfiles([
      shown.id,
      ...previous.map((review) => review.id),
    ]);

    return mapRequestDetailsRow(shown, profiles, previous);
  });
};
