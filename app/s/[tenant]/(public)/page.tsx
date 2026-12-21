import { ExploreEmptyState } from '@/app/s/[tenant]/_components/profiles/ExploreEmptyState';
import { ExploreProfiles } from '@/app/s/[tenant]/_components/profiles/ExploreProfiles';
import { ProfileDetailWrapper } from '@/app/s/[tenant]/_components/profiles/ProfileDetailWrapper';
import styles from '@/app/s/[tenant]/dashboard.module.css';
import { getOrgIdBySlug } from '@/lib/auth/getOrgIdBySlug';
import { getPublishedProfileCards } from '@/lib/data/profiles/profileData';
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

  const profiles = await getPublishedProfileCards(orgId);

  if (profiles.length === 0) {
    return (
      <div className='flex h-full flex-col'>
        <ExploreEmptyState title='No candidates yet' description='Check back later.' />
      </div>
    );
  }

  return (
    <>
      <div
        id='profiles-container'
        className={cn(
          'flex min-h-full flex-col transition-all duration-100',
          profileId
            ? 'no-scrollbar h-full w-1/2 overflow-y-scroll border-r px-10 pt-16 pb-8'
            : styles['dashboard-page-container'],
        )}
      >
        <div className='flex flex-1 flex-col'>
          <h1 className='text-2xl font-semibold'>Explore candidates</h1>

          <ExploreProfiles profiles={profiles} isProfileOpen={!!profileId} />
        </div>
      </div>

      {profileId && (
        <ProfileDetailWrapper key={profileId} orgId={orgId} profileId={profileId} />
      )}
    </>
  );
};

export default PublicPage;
