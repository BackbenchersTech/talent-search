'use client';

import { DataTable } from '@/app/s/[tenant]/_components/candidates/DataTable';
import { SHARE_PAGES_TABLE_COLUMNS } from '@/app/s/[tenant]/_components/sharePages/SharePagesTableColumns';
import { SharePageListItem } from '@/lib/data/sharePages/shareTypes';

const SharePagesEmptyState = () => (
  <div className='flex flex-col items-center gap-1 whitespace-normal'>
    <p className='font-medium'>No share pages yet</p>
    <p className='text-sm text-gray-600'>
      Create a curated page of profiles to share with your clients and hiring managers, or
      to market your bench.
    </p>
  </div>
);

export const SharePagesTable = ({ sharePages }: { sharePages: SharePageListItem[] }) => (
  <DataTable
    data={sharePages}
    columns={SHARE_PAGES_TABLE_COLUMNS}
    emptyMessage={<SharePagesEmptyState />}
  />
);
