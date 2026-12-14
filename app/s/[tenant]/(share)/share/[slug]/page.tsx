import { SharePageUnavailable } from '@/app/s/[tenant]/_components/sharePages/SharePageUnavailable';
import { WarningNotice } from '@/app/s/[tenant]/_components/WarningNotice';
import styles from '@/app/s/[tenant]/dashboard.module.css';
import { getOrgIdBySlug } from '@/lib/auth/getOrgIdBySlug';
import { getSharePageView } from '@/lib/data/sharePages/sharePageData';
import { ShareAccess } from '@/lib/data/sharePages/sharePageTypes';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

interface SharePageRouteProps {
  params: Promise<{ tenant: string; slug: string }>;
}

export const generateMetadata = async ({
  params,
}: SharePageRouteProps): Promise<Metadata> => {
  const { tenant, slug } = await params;
  const orgId = await getOrgIdBySlug(tenant);
  const view = orgId ? await getSharePageView(orgId, slug) : null;

  if (view?.kind !== 'page') {
    return { title: 'Page not available', robots: { index: false, follow: false } };
  }

  const isIndexable = view.page.access === ShareAccess.OPEN && !view.isDraft;

  return {
    title: view.page.title,
    robots: { index: isIndexable, follow: isIndexable },
  };
};

const SharePage = async ({ params }: SharePageRouteProps) => {
  const { tenant, slug } = await params;
  const orgId = await getOrgIdBySlug(tenant);

  if (!orgId) {
    notFound();
  }

  const view = await getSharePageView(orgId, slug);

  if (view.kind === 'unavailable') {
    return <SharePageUnavailable />;
  }

  return (
    <div className={styles['dashboard-page-container']}>
      {view.isDraft && (
        <WarningNotice className='mb-6'>
          Draft. Only your team can see this page.
        </WarningNotice>
      )}

      <h1 className='text-2xl font-semibold'>{view.page.title}</h1>
    </div>
  );
};

export default SharePage;
