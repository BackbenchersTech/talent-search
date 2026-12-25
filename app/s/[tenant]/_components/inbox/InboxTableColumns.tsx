'use client';

import { formatDateTime } from '@/app/s/[tenant]/_utils/dateTime';
import { InboxRow, REQUEST_KIND_LABELS } from '@/lib/data/requests/requestTypes';
import { cn } from '@/lib/utils/cn';
import { ColumnDef } from '@tanstack/react-table';

export const INBOX_TABLE_COLUMNS: ColumnDef<InboxRow>[] = [
  {
    id: 'from',
    header: 'From',
    cell: ({ row }) => {
      const { name, email, isUnread } = row.original;

      return (
        <div className='flex items-center gap-2'>
          <span
            aria-hidden
            className={cn('size-2 shrink-0 rounded-full', isUnread && 'bg-brand')}
          />
          <div className='flex max-w-64 min-w-0 flex-col'>
            <span
              className={cn('truncate', isUnread ? 'font-semibold' : 'font-normal')}
              title={name}
            >
              {name}
              {isUnread && <span className='sr-only'> (unread)</span>}
            </span>
            <span className='truncate text-sm text-gray-600' title={email}>
              {email}
            </span>
          </div>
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
