'use client';

import { DataTable } from '@/app/s/[tenant]/_components/candidates/DataTable';
import { CreateSharePageButton } from '@/app/s/[tenant]/_components/sharePages/CreateSharePageButton';
import { SHARE_PAGES_TABLE_COLUMNS } from '@/app/s/[tenant]/_components/sharePages/SharePagesTableColumns';
import { StatusFilter } from '@/app/s/[tenant]/_components/StatusFilter';
import { parseSharePageStatus } from '@/app/s/[tenant]/_utils/sharePageTable';
import { Button } from '@/components/ui/button';
import {
  SHARE_PAGE_STATUS_LABELS,
  SharePageListItem,
  SharePageStatus,
} from '@/lib/data/sharePages/sharePageTypes';
import { tenantPath } from '@/lib/tenancy/paths';
import { useParams, useRouter, useSearchParams } from 'next/navigation';

const STATUS_OPTIONS = Object.values(SharePageStatus).map((value) => ({
  value,
  label: SHARE_PAGE_STATUS_LABELS[value],
}));

const SharePagesEmptyState = () => (
  <div className='flex flex-col items-center gap-3 whitespace-normal'>
    <div className='flex flex-col items-center gap-1'>
      <p className='font-medium'>No share pages yet</p>
      <p className='text-sm text-gray-600'>
        Create a curated page of profiles to share with your clients and hiring managers,
        or to market your bench.
      </p>
    </div>

    <CreateSharePageButton />
  </div>
);

interface NoMatchingSharePagesProps {
  status: SharePageStatus;
  onClearFilter: () => void;
}

const NoMatchingSharePages = ({ status, onClearFilter }: NoMatchingSharePagesProps) => (
  <div className='flex flex-col items-center gap-2 whitespace-normal'>
    <p>No {SHARE_PAGE_STATUS_LABELS[status].toLowerCase()} share pages</p>

    <Button variant='outline' size='sm' onClick={onClearFilter}>
      Clear filter
    </Button>
  </div>
);

export const SharePagesTable = ({ sharePages }: { sharePages: SharePageListItem[] }) => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { tenant } = useParams<{ tenant: string }>();
  const status = parseSharePageStatus(searchParams.get('status'));

  const visibleSharePages = status
    ? sharePages.filter((sharePage) => sharePage.status === status)
    : sharePages;

  const handleStatusChange = (next: SharePageStatus | undefined) => {
    const params = new URLSearchParams(searchParams.toString());
    if (next) {
      params.set('status', next);
    } else {
      params.delete('status');
    }

    // every page is already loaded, so only the address bar changes; Next syncs
    // useSearchParams to it and the filter survives a refresh or the back button
    const query = params.toString();
    window.history.replaceState(null, '', query ? `?${query}` : window.location.pathname);
  };

  return (
    <div className='flex flex-col gap-4'>
      {/* the row keeps its height when empty so the table doesn't jump on the first page */}
      <div className='flex min-h-9 items-center justify-end gap-2'>
        {sharePages.length > 0 && (
          <>
            <StatusFilter
              options={STATUS_OPTIONS}
              status={status}
              onStatusChange={handleStatusChange}
            />

            <CreateSharePageButton />
          </>
        )}
      </div>

      <DataTable
        data={visibleSharePages}
        columns={SHARE_PAGES_TABLE_COLUMNS}
        onRowClick={(sharePage) =>
          router.push(tenantPath(tenant, `/share-pages/${sharePage.id}`))
        }
        emptyMessage={
          status && sharePages.length > 0 ? (
            <NoMatchingSharePages
              status={status}
              onClearFilter={() => handleStatusChange(undefined)}
            />
          ) : (
            <SharePagesEmptyState />
          )
        }
      />
    </div>
  );
};
