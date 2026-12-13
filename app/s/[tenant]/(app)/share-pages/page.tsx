import { PageContainer } from '@/app/s/[tenant]/_components/PageContainer';
import { SharePagesTable } from '@/app/s/[tenant]/_components/sharePages/SharePagesTable';
import { getAppContext } from '@/lib/auth/getAppContext';
import { getSharePages } from '@/lib/data/sharePages/sharePageData';

const SharePagesPage = async () => {
  const { orgId } = await getAppContext();
  const sharePages = await getSharePages(orgId);

  return (
    <PageContainer>
      <h1 className='text-2xl font-semibold'>Share Pages</h1>

      <div className='mt-6 w-full'>
        <SharePagesTable sharePages={sharePages} />
      </div>
    </PageContainer>
  );
};

export default SharePagesPage;
