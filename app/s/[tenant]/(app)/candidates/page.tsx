import { CandidatesTable } from '@/app/s/[tenant]/_components/candidates/CandidatesTable';
import { PageContainer } from '@/app/s/[tenant]/_components/PageContainer';
import { getAppContext } from '@/lib/auth/getAppContext';
import { getCandidatesWithProfilesPage } from '@/lib/data/candidates/candidateData';
import {
  parseCandidatesSearch,
  parseCandidatesSort,
  parseCandidateStatus,
} from '@/app/s/[tenant]/_utils/candidateTable';

const PAGE_SIZE = 10;

const CandidatesPage = async ({
  searchParams,
}: {
  searchParams: Promise<{
    page?: string;
    sort?: string;
    order?: string;
    status?: string;
    q?: string;
  }>;
}) => {
  const { orgId } = await getAppContext();

  const params = await searchParams;
  const requestedPage = Number(params.page);
  const page = Math.max(1, Number.isInteger(requestedPage) ? requestedPage : 1);
  const sort = parseCandidatesSort(params);
  const status = parseCandidateStatus(params.status);
  const search = parseCandidatesSearch(params.q);

  let candidatesPage = await getCandidatesWithProfilesPage(orgId, {
    page,
    pageSize: PAGE_SIZE,
    sort,
    status,
    search,
  });

  // serve the last page when the link is stale (e.g. candidates were removed)
  if (candidatesPage.rows.length === 0 && page > candidatesPage.totalPages) {
    candidatesPage = await getCandidatesWithProfilesPage(orgId, {
      page: candidatesPage.totalPages,
      pageSize: PAGE_SIZE,
      sort,
      status,
      search,
    });
  }

  return (
    <PageContainer>
      <h1 className='text-2xl font-semibold'>Candidate management</h1>

      <div className='mt-6 w-full'>
        <CandidatesTable
          candidatesPage={candidatesPage}
          pageSize={PAGE_SIZE}
          sort={sort}
          status={status}
          search={search}
        />
      </div>
    </PageContainer>
  );
};

export default CandidatesPage;
