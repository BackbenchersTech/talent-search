import { InboxTable } from '@/app/s/[tenant]/_components/inbox/InboxTable';
import { PageContainer } from '@/app/s/[tenant]/_components/PageContainer';
import { getAppContext } from '@/lib/auth/getAppContext';
import { getInboxPage } from '@/lib/data/requests/requestData';
import { InboxView } from '@/lib/data/requests/requestTypes';
import { getOrCreateUserId } from '@/lib/data/users/userData';

const PAGE_SIZE = 10;

const InboxPage = async ({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; view?: string }>;
}) => {
  const { clerkUserId, orgId } = await getAppContext();
  const userId = await getOrCreateUserId(clerkUserId);

  const params = await searchParams;
  const view = params.view === InboxView.ALL ? InboxView.ALL : InboxView.MINE;
  const requestedPage = Number(params.page);
  const page = Math.max(1, Number.isInteger(requestedPage) ? requestedPage : 1);

  const query = { pageSize: PAGE_SIZE, view, userId };
  let inboxPage = await getInboxPage(orgId, { ...query, page });

  // serve the last page when the link is stale (e.g. requests were removed)
  if (inboxPage.rows.length === 0 && page > inboxPage.totalPages) {
    inboxPage = await getInboxPage(orgId, { ...query, page: inboxPage.totalPages });
  }

  return (
    <PageContainer>
      <h1 className='text-2xl font-semibold'>Inbox</h1>

      <div className='mt-6 w-full'>
        <InboxTable inboxPage={inboxPage} pageSize={PAGE_SIZE} view={view} />
      </div>
    </PageContainer>
  );
};

export default InboxPage;
