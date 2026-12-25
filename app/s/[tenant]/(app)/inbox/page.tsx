import { InboxTable } from '@/app/s/[tenant]/_components/inbox/InboxTable';
import { PageContainer } from '@/app/s/[tenant]/_components/PageContainer';
import { getAppContext } from '@/lib/auth/getAppContext';
import { getInboxPage } from '@/lib/data/requests/requestData';

const PAGE_SIZE = 10;

const InboxPage = async ({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) => {
  const { orgId } = await getAppContext();

  const requestedPage = Number((await searchParams).page);
  const page = Math.max(1, Number.isInteger(requestedPage) ? requestedPage : 1);

  let inboxPage = await getInboxPage(orgId, { page, pageSize: PAGE_SIZE });

  // serve the last page when the link is stale (e.g. requests were removed)
  if (inboxPage.rows.length === 0 && page > inboxPage.totalPages) {
    inboxPage = await getInboxPage(orgId, {
      page: inboxPage.totalPages,
      pageSize: PAGE_SIZE,
    });
  }

  return (
    <PageContainer>
      <h1 className='text-2xl font-semibold'>Inbox</h1>

      <div className='mt-6 w-full'>
        <InboxTable inboxPage={inboxPage} pageSize={PAGE_SIZE} />
      </div>
    </PageContainer>
  );
};

export default InboxPage;
