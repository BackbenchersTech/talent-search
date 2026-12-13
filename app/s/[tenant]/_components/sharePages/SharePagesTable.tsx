'use client';

import { DataTable } from '@/app/s/[tenant]/_components/candidates/DataTable';
import { CreateSharePageButton } from '@/app/s/[tenant]/_components/sharePages/CreateSharePageButton';
import { SHARE_PAGES_TABLE_COLUMNS } from '@/app/s/[tenant]/_components/sharePages/SharePagesTableColumns';
import { SharePageListItem } from '@/lib/data/sharePages/sharePageTypes';
import { tenantPath } from '@/lib/tenancy/paths';
import { useParams, useRouter } from 'next/navigation';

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

export const SharePagesTable = ({ sharePages }: { sharePages: SharePageListItem[] }) => {
  const router = useRouter();
  const { tenant } = useParams<{ tenant: string }>();

  return (
    <div className='flex flex-col gap-4'>
      {/* the row keeps its height when empty so the table doesn't jump on the first page */}
      <div className='flex min-h-9 justify-end'>
        {sharePages.length > 0 && <CreateSharePageButton />}
      </div>

      <DataTable
        data={sharePages}
        columns={SHARE_PAGES_TABLE_COLUMNS}
        onRowClick={(sharePage) =>
          router.push(tenantPath(tenant, `/share-pages/${sharePage.id}`))
        }
        emptyMessage={<SharePagesEmptyState />}
      />
    </div>
  );
};
