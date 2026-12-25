'use client';

import { DataTable } from '@/app/s/[tenant]/_components/candidates/DataTable';
import { INBOX_TABLE_COLUMNS } from '@/app/s/[tenant]/_components/inbox/InboxTableColumns';
import { RequestDialog } from '@/app/s/[tenant]/_components/inbox/RequestDialog';
import { Pagination } from '@/app/s/[tenant]/_components/Pagination';
import { InboxPage, InboxRequest } from '@/lib/data/requests/requestTypes';
import { cn } from '@/lib/utils/cn';
import { useRouter, useSearchParams } from 'next/navigation';
import { useTransition } from 'react';

interface InboxTableProps {
  inboxPage: InboxPage;
  pageSize: number;
}

export const InboxTable = ({ inboxPage, pageSize }: InboxTableProps) => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const requestId = searchParams.get('request');

  const getUrl = (mutate: (params: URLSearchParams) => void) => {
    const params = new URLSearchParams(searchParams.toString());
    mutate(params);
    return `?${params}`;
  };

  const handlePageChange = (nextPage: number) => {
    const url = getUrl((params) => params.set('page', String(nextPage)));
    startTransition(() => router.replace(url));
  };

  // history, not the router: the list hasn't changed, so the server isn't asked again
  const openRequest = (request: InboxRequest) => {
    const url = getUrl((params) => params.set('request', request.id));
    window.history.replaceState(null, '', url);
  };

  const closeRequest = () => {
    const url = getUrl((params) => params.delete('request'));
    window.history.replaceState(null, '', url);
  };

  return (
    <div className='flex flex-col gap-4'>
      <div
        aria-busy={isPending}
        className={cn(
          'transition-opacity',
          isPending && 'pointer-events-none opacity-50',
        )}
      >
        <DataTable
          data={inboxPage.rows}
          columns={INBOX_TABLE_COLUMNS}
          onRowClick={openRequest}
          isLoading={isPending}
          emptyMessage='No requests yet'
        />
      </div>

      {inboxPage.totalPages > 1 && (
        <Pagination
          page={inboxPage.page}
          pageSize={pageSize}
          total={inboxPage.total}
          totalPages={inboxPage.totalPages}
          onPageChange={handlePageChange}
          disabled={isPending}
        />
      )}

      <RequestDialog
        open={Boolean(requestId)}
        onOpenChange={(open) => {
          if (!open) closeRequest();
        }}
      />
    </div>
  );
};
