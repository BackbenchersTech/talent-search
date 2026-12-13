'use client';

import {
  SHARE_ACCESS_LABELS,
  SharePageListItem,
} from '@/lib/data/sharePages/sharePageTypes';
import { ColumnDef } from '@tanstack/react-table';

const dateFormat = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
});

const timeFormat = new Intl.DateTimeFormat('en-US', {
  hour: 'numeric',
  minute: 'numeric',
  hour12: true,
});

export const SHARE_PAGES_TABLE_COLUMNS: ColumnDef<SharePageListItem>[] = [
  {
    id: 'title',
    header: 'Page name',
    cell: ({ row }) => (
      <span className='block max-w-64 truncate font-medium' title={row.original.title}>
        {row.original.title}
      </span>
    ),
  },
  {
    id: 'address',
    header: 'Address',
    cell: ({ row }) => {
      const address = `/share/${row.original.slug}`;

      return (
        <span className='block max-w-64 truncate text-gray-600' title={address}>
          {address}
        </span>
      );
    },
  },
  {
    id: 'profiles',
    header: 'Profiles',
    cell: ({ row }) => row.original.profileCount,
  },
  {
    id: 'names',
    header: 'Names',
    cell: ({ row }) => (row.original.showCandidateNames ? 'Shown' : 'Hidden'),
  },
  {
    id: 'access',
    header: 'Access',
    cell: ({ row }) => SHARE_ACCESS_LABELS[row.original.access],
  },
  {
    id: 'createdBy',
    header: 'Created by',
    cell: ({ row }) => {
      const { creatorLabel } = row.original;

      return creatorLabel ? (
        <span className='block max-w-48 truncate' title={creatorLabel}>
          {creatorLabel}
        </span>
      ) : (
        <span className='text-gray-400'>-</span>
      );
    },
  },
  {
    id: 'updated',
    header: 'Updated',
    cell: ({ row }) => {
      const { updatedAt } = row.original;

      return (
        <div className='flex flex-col'>
          <span>{dateFormat.format(updatedAt)}</span>
          <span className='text-sm text-gray-600'>
            {timeFormat.format(updatedAt).toLowerCase()}
          </span>
        </div>
      );
    },
  },
];
