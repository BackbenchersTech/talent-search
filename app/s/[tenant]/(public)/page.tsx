import { ExploreProfiles } from '@/app/s/[tenant]/_components/profiles/ExploreProfiles';
import { ExploreSearch } from '@/app/s/[tenant]/_components/profiles/ExploreSearch';
import { ProfileDetailWrapper } from '@/app/s/[tenant]/_components/profiles/ProfileDetailWrapper';
import styles from '@/app/s/[tenant]/dashboard.module.css';
import { getOrgIdBySlug } from '@/lib/auth/getOrgIdBySlug';
import { getProfilesPage } from '@/lib/data/profiles/profileData';
import { EXPLORE_PAGE_SIZE } from '@/lib/data/profiles/profileTypes';
import { cn } from '@/lib/utils/cn';
import { notFound } from 'next/navigation';

const PublicPage = async ({
  params,
  searchParams,
}: {
  params: Promise<{ tenant: string }>;
  searchParams: Promise<{ profileId?: string }>;
}) => {
  const { tenant } = await params;
  const queryParams = await searchParams;
  const profileId = queryParams?.profileId;
  const orgId = await getOrgIdBySlug(tenant);

  if (!orgId) {
    notFound();
  }

  const { rows, nextCursor, total } = await getProfilesPage(orgId, {
    limit: EXPLORE_PAGE_SIZE,
  });

  return (
    <>
      <div
        id='profiles-container'
        className={cn(
          'transition-all duration-100',
          profileId
            ? 'no-scrollbar h-full w-1/2 overflow-y-scroll border-r px-10 pt-16 pb-8'
            : styles['dashboard-page-container'],
        )}
      >
        <div className='flex flex-col'>
          <h1 className='text-2xl font-semibold'>Explore candidates</h1>

          <div className='mt-5 w-full max-w-[500px]'>
            <ExploreSearch />
          </div>

          <div className='mt-6 w-full'>
            <ExploreProfiles
              initialRows={rows}
              initialCursor={nextCursor}
              total={total}
            />
          </div>
        </div>
      </div>

      {profileId && (
        <ProfileDetailWrapper key={profileId} orgId={orgId} profileId={profileId} />
      )}
    </>
  );
};

export default PublicPage;
