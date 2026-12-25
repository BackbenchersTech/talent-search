import { ProfileCard } from '@/app/s/[tenant]/_components/profiles/ProfileCard';
import { ProfileGrid } from '@/app/s/[tenant]/_components/profiles/ProfileGrid';
import { ReviewCardDecisionBadge } from '@/app/s/[tenant]/_components/review/ReviewCardDecisionBadge';
import { SharePageGate } from '@/app/s/[tenant]/_components/sharePages/SharePageGate';
import { SharePageProfilePanel } from '@/app/s/[tenant]/_components/sharePages/SharePageProfilePanel';
import { SharePageUnavailable } from '@/app/s/[tenant]/_components/sharePages/SharePageUnavailable';
import { WarningNotice } from '@/app/s/[tenant]/_components/WarningNotice';
import styles from '@/app/s/[tenant]/dashboard.module.css';
import { getOrgIdBySlug } from '@/lib/auth/getOrgIdBySlug';
import { getSharePageView } from '@/lib/data/sharePages/sharePageData';
import { ShareAccess } from '@/lib/data/sharePages/sharePageTypes';
import { cn } from '@/lib/utils/cn';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

interface SharePageRouteProps {
  params: Promise<{ tenant: string; slug: string }>;
  searchParams: Promise<{ profileId?: string }>;
}

export const generateMetadata = async ({
  params,
}: Pick<SharePageRouteProps, 'params'>): Promise<Metadata> => {
  const { tenant, slug } = await params;
  const orgId = await getOrgIdBySlug(tenant);
  const view = orgId ? await getSharePageView(orgId, slug) : null;

  if (view?.kind === 'gate') {
    return { title: 'Protected page', robots: { index: false, follow: false } };
  }

  if (view?.kind !== 'page') {
    return { title: 'Page not available', robots: { index: false, follow: false } };
  }

  const isIndexable = view.page.access === ShareAccess.OPEN && !view.isDraft;

  return {
    title: view.page.title,
    robots: { index: isIndexable, follow: isIndexable },
  };
};

const SharePage = async ({ params, searchParams }: SharePageRouteProps) => {
  const { tenant, slug } = await params;
  const { profileId } = await searchParams;
  const orgId = await getOrgIdBySlug(tenant);

  if (!orgId) {
    notFound();
  }

  const view = await getSharePageView(orgId, slug);

  if (view.kind === 'unavailable') {
    return <SharePageUnavailable />;
  }

  if (view.kind === 'gate') {
    return <SharePageGate slug={slug} />;
  }

  return (
    <>
      <div
        className={cn(
          'transition-all duration-100',
          profileId
            ? 'no-scrollbar h-full w-1/2 overflow-y-scroll border-r px-10 pt-16 pb-8'
            : styles['dashboard-page-container'],
        )}
      >
        {view.isDraft && (
          <WarningNotice className='mb-6'>
            Draft. Only your team can see this page.
          </WarningNotice>
        )}

        <h1 className='text-2xl font-semibold'>{view.page.title}</h1>

        <div className='mt-6 w-full'>
          {view.profiles.length === 0 ? (
            <p className='text-sm text-gray-500'>No profiles on this page right now.</p>
          ) : (
            <ProfileGrid>
              {view.profiles.map((profile) => (
                <ProfileCard
                  key={profile.id}
                  profileWithCandidate={profile}
                  href={`?profileId=${profile.id}`}
                  candidateName={profile.candidateName}
                  badge={<ReviewCardDecisionBadge profileId={profile.id} />}
                />
              ))}
            </ProfileGrid>
          )}
        </div>
      </div>

      {profileId && (
        <SharePageProfilePanel
          key={profileId}
          orgId={orgId}
          profileId={profileId}
          profiles={view.profiles}
        />
      )}
    </>
  );
};

export default SharePage;
