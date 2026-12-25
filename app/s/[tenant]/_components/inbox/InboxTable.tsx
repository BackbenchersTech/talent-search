'use client';

import { DataTable } from '@/app/s/[tenant]/_components/candidates/DataTable';
import { INBOX_TABLE_COLUMNS } from '@/app/s/[tenant]/_components/inbox/InboxTableColumns';
import { Pagination } from '@/app/s/[tenant]/_components/Pagination';
import { InboxPage } from '@/lib/data/requests/requestTypes';
import { cn } from '@/lib/utils/cn';
import { useRouter } from 'next/navigation';
import { useTransition } from 'react';

interface InboxTableProps {
  inboxPage: InboxPage;
  pageSize: number;
}

export const InboxTable = ({ inboxPage, pageSize }: InboxTableProps) => {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const handlePageChange = (nextPage: number) => {
    startTransition(() => router.replace(`?page=${nextPage}`));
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
    </div>
  );
};
