'use client';

import { CandidatesEmptyState } from '@/app/s/[tenant]/_components/candidates/CandidatesEmptyState';
import { CandidatesSearch } from '@/app/s/[tenant]/_components/candidates/CandidatesSearch';
import { getCandidatesTableColumns } from '@/app/s/[tenant]/_components/candidates/CandidatesTableColumns';
import { CreateCandidateButtonAndDialog } from '@/app/s/[tenant]/_components/candidates/CreateCandidateButtonAndDialog';
import { DataTable } from '@/app/s/[tenant]/_components/candidates/DataTable';
import { Pagination } from '@/app/s/[tenant]/_components/Pagination';
import { StatusFilter } from '@/app/s/[tenant]/_components/StatusFilter';
import { CandidatesPage } from '@/lib/data/candidates/candidateData';
import {
  CANDIDATE_STATUS_LABELS,
  CandidatesSort,
  CandidatesSortColumn,
  CandidateStatus,
  CandidateWithProfiles,
} from '@/lib/data/candidates/candidateTypes';
import {
  candidatesSortToParams,
  toggleCandidatesSort,
} from '@/app/s/[tenant]/_utils/candidateTable';
import { cn } from '@/lib/utils/cn';
import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useOptimistic, useTransition } from 'react';

const STATUS_OPTIONS = Object.values(CandidateStatus).map((value) => ({
  value,
  label: CANDIDATE_STATUS_LABELS[value],
}));

interface CandidatesTableProps {
  candidatesPage: CandidatesPage;
  pageSize: number;
  sort: CandidatesSort;
  status?: CandidateStatus;
  search: string;
}

export const CandidatesTable = ({
  candidatesPage,
  pageSize,
  sort,
  status,
  search,
}: CandidatesTableProps) => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  // searchParams, plus any change that is still loading
  const [query, setQuery] = useOptimistic(searchParams.toString());
  // the exact ?q= text: trimming it here would delete a space typed before a pause
  const searchText = new URLSearchParams(query).get('q') ?? '';

  const updateParams = useCallback(
    (mutate: (params: URLSearchParams) => void) => {
      const params = new URLSearchParams(query);
      mutate(params);
      const next = `?${params.toString()}`;
      // update the address bar immediately; Next syncs useSearchParams to it
      // (navigations themselves only commit the URL once the server data arrives)
      window.history.replaceState(null, '', next);
      startTransition(() => {
        setQuery(params.toString());
        router.replace(next);
      });
    },
    [query, router, setQuery],
  );

  const handleSortChange = useCallback(
    (column: CandidatesSortColumn) => {
      const next = toggleCandidatesSort(sort, column);
      updateParams((params) => {
        params.delete('page');
        candidatesSortToParams(next, params);
      });
    },
    [updateParams, sort],
  );

  const handleStatusChange = useCallback(
    (next: CandidateStatus | undefined) => {
      updateParams((params) => {
        // a changed result set can only be valid from the first page
        params.delete('page');
        if (next) {
          params.set('status', next);
        } else {
          params.delete('status');
        }
      });
    },
    [updateParams],
  );

  const handleSearchChange = useCallback(
    (next: string) => {
      // e.g. typed and erased before it was applied; navigating would reset the page
      if (next === searchText) return;

      updateParams((params) => {
        params.delete('page');
        if (next) {
          params.set('q', next);
        } else {
          params.delete('q');
        }
      });
    },
    [searchText, updateParams],
  );

  const handlePageChange = useCallback(
    (nextPage: number) => {
      updateParams((params) => params.set('page', String(nextPage)));
    },
    [updateParams],
  );

  const handleRowClick = useCallback(
    (candidate: CandidateWithProfiles) => router.push(`candidates/${candidate.id}`),
    [router],
  );

  return (
    <div className='flex flex-col gap-4'>
      {/* search takes a full row when narrow; filter and CTA share the row below */}
      <div className='grid grid-cols-2 items-center gap-2 sm:flex sm:flex-row sm:items-center'>
        <div className='col-span-2 sm:w-[500px] sm:min-w-0'>
          <CandidatesSearch search={searchText} onSearchChange={handleSearchChange} />
        </div>

        <div className='justify-self-start sm:ml-auto sm:justify-self-auto'>
          <StatusFilter
            options={STATUS_OPTIONS}
            status={status}
            onStatusChange={handleStatusChange}
          />
        </div>

        <div className='flex justify-end'>
          <CreateCandidateButtonAndDialog />
        </div>
      </div>

      <div
        aria-busy={isPending}
        className={cn(
          'transition-opacity',
          isPending && 'pointer-events-none opacity-50',
        )}
      >
        <DataTable
          data={candidatesPage.rows}
          columns={getCandidatesTableColumns(sort, handleSortChange)}
          onRowClick={handleRowClick}
          isLoading={isPending}
          emptyMessage={
            <CandidatesEmptyState
              search={search}
              status={status}
              onClearSearch={() => handleSearchChange('')}
            />
          }
        />
      </div>

      {candidatesPage.total > 0 && (
        <Pagination
          page={candidatesPage.page}
          pageSize={pageSize}
          total={candidatesPage.total}
          totalPages={candidatesPage.totalPages}
          itemsLabel='candidates'
          onPageChange={handlePageChange}
          disabled={isPending}
        />
      )}
    </div>
  );
};
