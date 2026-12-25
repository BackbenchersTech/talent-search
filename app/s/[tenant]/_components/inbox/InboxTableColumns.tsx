'use client';

import { formatDateTime } from '@/app/s/[tenant]/_utils/dateTime';
import { InboxRequest, REQUEST_KIND_LABELS } from '@/lib/data/requests/requestTypes';
import { ColumnDef } from '@tanstack/react-table';

export const INBOX_TABLE_COLUMNS: ColumnDef<InboxRequest>[] = [
  {
    id: 'from',
    header: 'From',
    cell: ({ row }) => {
      const { name, email } = row.original;

      return (
        <div className='flex max-w-64 flex-col'>
          <span className='truncate font-medium' title={name}>
            {name}
          </span>
          <span className='truncate text-sm text-gray-600' title={email}>
            {email}
          </span>
        </div>
      );
    },
  },
  {
    id: 'kind',
    header: 'Type',
    cell: ({ row }) => REQUEST_KIND_LABELS[row.original.kind],
  },
  {
    id: 'sharePage',
    header: 'Share page',
    cell: ({ row }) => {
      const { sharePageTitle } = row.original;

      return sharePageTitle ? (
        <span className='block max-w-64 truncate' title={sharePageTitle}>
          {sharePageTitle}
        </span>
      ) : (
        <span className='text-gray-400'>-</span>
      );
    },
  },
  {
    id: 'received',
    header: 'Received',
    cell: ({ row }) => formatDateTime(row.original.receivedAt),
  },
];
